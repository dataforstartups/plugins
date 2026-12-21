import { readFileSync, readdirSync, lstatSync, realpathSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Ajv2020 from "ajv/dist/2020.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");
const SCHEMA_DIR = path.join(REPO_ROOT, "schemas", "1.1.0");

const SKILL_NAME_RE = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;
const ICON_FILENAME_RE = /^icon\.(png|svg|webp)$/;
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const SENSITIVE_HEADER_RE = /^(authorization|proxy-authorization|cookie|x-api-key|api-key|x-auth-token|x-access-token)$/i;
const SENSITIVE_VALUE_RE = /\b(bearer\s+\S+|sk_[a-z0-9_-]{8,}|ghp_[a-z0-9]{10,}|secret[_-]?key)\b/i;

function loadJson(filePath, label, errors) {
  let raw;
  try {
    raw = readFileSync(filePath, "utf8");
  } catch (err) {
    errors.push(`${label}: unable to read file (${err.message})`);
    return { ok: false, value: undefined };
  }
  try {
    return { ok: true, value: JSON.parse(raw) };
  } catch (err) {
    errors.push(`${label}: invalid JSON (${err.message})`);
    return { ok: false, value: undefined };
  }
}

function isContained(realRoot, targetPath) {
  const realTarget = realpathSync(targetPath);
  const rel = path.relative(realRoot, realTarget);
  return rel !== "" && !rel.startsWith("..") && !path.isAbsolute(rel);
}

function extractSchemaVersion(schemaUrl) {
  if (typeof schemaUrl !== "string") return null;
  const match = schemaUrl.match(/^https:\/\/agent-plugins\.org\/schemas\/([^/]+)\//);
  return match ? match[1] : null;
}

function formatAjvErrors(label, ajvErrors) {
  return (ajvErrors ?? []).map((err) => {
    const loc = err.instancePath ? `${label}${err.instancePath}` : label;
    return `${loc}: ${err.message}`;
  });
}

function parseFrontmatter(content) {
  const normalized = content.replace(/\r\n/g, "\n");
  if (!normalized.startsWith("---\n")) {
    return { error: "missing YAML frontmatter opening delimiter (---)" };
  }
  const endIdx = normalized.indexOf("\n---\n", 4);
  const eofEndIdx = endIdx === -1 && normalized.endsWith("\n---") ? normalized.length - 4 : endIdx;
  if (eofEndIdx === -1) {
    return { error: "missing YAML frontmatter closing delimiter (---)" };
  }

  const yamlBlock = normalized.slice(4, eofEndIdx);
  const body = normalized.slice(eofEndIdx + 5).trim();
  const fields = {};
  let currentMapKey = null;
  let currentBlock = null;

  const flushBlock = () => {
    if (!currentBlock) return;
    const { key, style, lines } = currentBlock;
    const trimmed = [...lines];
    while (trimmed.length > 0 && trimmed[trimmed.length - 1] === "") {
      trimmed.pop();
    }
    if (style === "|") {
      fields[key] = trimmed.join("\n");
    } else {
      // Folded block scalar (>): join consecutive non-empty lines with spaces
      const paragraphs = [];
      let current = [];
      for (const line of trimmed) {
        if (line === "") {
          if (current.length > 0) {
            paragraphs.push(current.join(" "));
            current = [];
          }
        } else {
          current.push(line);
        }
      }
      if (current.length > 0) {
        paragraphs.push(current.join(" "));
      }
      fields[key] = paragraphs.join("\n");
    }
    currentBlock = null;
  };

  for (const rawLine of yamlBlock.split("\n")) {
    if (currentBlock) {
      if (rawLine.trim() === "") {
        currentBlock.lines.push("");
        continue;
      }
      if (/^\s+/.test(rawLine)) {
        currentBlock.lines.push(rawLine.trim());
        continue;
      }
      flushBlock();
    }

    if (!rawLine.trim() || rawLine.trim().startsWith("#")) continue;

    if (/^\s+/.test(rawLine) && currentMapKey) {
      const subMatch = rawLine.match(/^\s+([A-Za-z0-9_-]+):\s*(.*)$/);
      if (subMatch) {
        fields[currentMapKey][subMatch[1]] = stripQuotes(subMatch[2].trim());
      }
      continue;
    }

    const match = rawLine.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!match) {
      return { error: `unrecognized frontmatter line: ${rawLine}` };
    }
    const [, key, rawVal] = match;
    const val = rawVal.trim();
    if (val === "") {
      fields[key] = {};
      currentMapKey = key;
    } else if (/^[>|][+-]?$/.test(val)) {
      currentBlock = { key, style: val[0], lines: [] };
      currentMapKey = null;
    } else {
      fields[key] = stripQuotes(val);
      currentMapKey = null;
    }
  }

  flushBlock();

  return { fields, body };
}

function stripQuotes(value) {
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1);
  }
  return value;
}

function extractMcpUrls(markdown) {
  const candidates = markdown.match(/https?:\/\/[^\s`"'<>)\]]+/g) ?? [];
  const results = [];
  for (const raw of candidates) {
    const cleaned = raw.replace(/[.,;:]+$/, "");
    try {
      const parsed = new URL(cleaned);
      if (parsed.pathname === "/mcp" || parsed.pathname.startsWith("/mcp/")) {
        results.push(cleaned);
      }
    } catch {
      // ignore non-URL tokens
    }
  }
  return [...new Set(results)];
}

export function validatePlugin(rootDir = REPO_ROOT, options = {}) {
  const errors = [];
  const realRoot = realpathSync(rootDir);

  const ajv = new Ajv2020({ allErrors: true, strict: false });
  const pluginSchema = JSON.parse(
    readFileSync(path.join(SCHEMA_DIR, "plugin.schema.json"), "utf8"),
  );
  const mcpSchema = JSON.parse(
    readFileSync(path.join(SCHEMA_DIR, "mcp.schema.json"), "utf8"),
  );
  const validatePluginSchema = ajv.compile(pluginSchema);
  const validateMcpSchema = ajv.compile(mcpSchema);

  // 1. Validate plugin.json
  const pluginJsonPath = path.join(rootDir, "plugin.json");
  if (!existsSync(pluginJsonPath)) {
    errors.push("plugin.json: required manifest file is missing");
    return { ok: false, errors };
  }
  if (!isContained(realRoot, pluginJsonPath)) {
    errors.push("plugin.json: resolves outside plugin root");
  }
  const pluginLoaded = loadJson(pluginJsonPath, "plugin.json", errors);
  const pluginManifest = pluginLoaded.ok ? pluginLoaded.value : undefined;
  if (pluginLoaded.ok && !validatePluginSchema(pluginManifest)) {
    errors.push(...formatAjvErrors("plugin.json", validatePluginSchema.errors));
  }

  // 2. Validate mcp.json
  const mcpJsonPath = path.join(rootDir, "mcp.json");
  let primaryMcpUrl = null;
  if (!existsSync(mcpJsonPath)) {
    errors.push("mcp.json: expected remote MCP configuration file is missing");
  } else {
    if (!isContained(realRoot, mcpJsonPath)) {
      errors.push("mcp.json: resolves outside plugin root");
    }
    const mcpLoaded = loadJson(mcpJsonPath, "mcp.json", errors);
    if (mcpLoaded.ok) {
      const mcpConfig = mcpLoaded.value;
      if (!validateMcpSchema(mcpConfig)) {
        errors.push(...formatAjvErrors("mcp.json", validateMcpSchema.errors));
      }

      if (mcpConfig && typeof mcpConfig === "object" && !Array.isArray(mcpConfig)) {
        const pluginVer = extractSchemaVersion(pluginManifest?.$schema);
        const mcpVer = extractSchemaVersion(mcpConfig.$schema);
        if (pluginVer && mcpVer && pluginVer !== mcpVer) {
          errors.push(
            `mcp.json: $schema version (${mcpVer}) does not match plugin.json (${pluginVer})`,
          );
        }

        const servers = mcpConfig.mcpServers ?? {};
        if (Object.keys(servers).length === 0) {
          errors.push("mcp.json: mcpServers must declare at least one server");
        }

        for (const [serverName, server] of Object.entries(servers)) {
          if (server?.type === "streamable-http" || server?.type === "sse") {
            try {
              const parsed = new URL(server.url);
              const isLoopback =
                parsed.hostname === "localhost" ||
                parsed.hostname === "127.0.0.1" ||
                parsed.hostname === "[::1]";
              if (parsed.protocol !== "https:" && !(parsed.protocol === "http:" && isLoopback)) {
                errors.push(
                  `mcp.json: server "${serverName}" non-loopback url must use https (${server.url})`,
                );
              }
              if (parsed.username || parsed.password) {
                errors.push(`mcp.json: server "${serverName}" url must not contain userinfo`);
              }
              if (parsed.hash) {
                errors.push(`mcp.json: server "${serverName}" url must not contain a fragment`);
              }
              if (serverName === "dataforstartups" || !primaryMcpUrl) {
                primaryMcpUrl = server.url;
              }
            } catch {
              errors.push(`mcp.json: server "${serverName}" url is not a valid absolute URL`);
            }

            if (server.headers && typeof server.headers === "object") {
              const seenNames = new Set();
              for (const [headerName, headerVal] of Object.entries(server.headers)) {
                const lower = headerName.toLowerCase();
                if (seenNames.has(lower)) {
                  errors.push(
                    `mcp.json: server "${serverName}" has duplicate header "${headerName}"`,
                  );
                }
                seenNames.add(lower);
                if (SENSITIVE_HEADER_RE.test(headerName) || SENSITIVE_VALUE_RE.test(String(headerVal))) {
                  errors.push(
                    `mcp.json: server "${serverName}" must not distribute tokens or secrets in header "${headerName}"`,
                  );
                }
              }
            }
          }
        }
      }
    }
  }

  // 3. Validate portable assets/
  const assetsDir = path.join(rootDir, "assets");
  if (existsSync(assetsDir)) {
    if (!isContained(realRoot, assetsDir)) {
      errors.push("assets: resolves outside plugin root");
    } else {
      const entries = readdirSync(assetsDir, { withFileTypes: true });
      let hasPng = false;
      for (const entry of entries) {
        const entryPath = path.join(assetsDir, entry.name);
        if (!isContained(realRoot, entryPath)) {
          errors.push(`assets/${entry.name}: resolves outside plugin root`);
          continue;
        }
        const stat = lstatSync(entryPath);
        if (stat.isDirectory()) {
          errors.push(`assets/${entry.name}: subdirectories are not permitted in assets/`);
          continue;
        }
        if (!ICON_FILENAME_RE.test(entry.name)) {
          errors.push(
            `assets/${entry.name}: unrecognized portable asset (expected lowercase icon.png, icon.svg, or icon.webp)`,
          );
          continue;
        }
        if (entry.name === "icon.png") {
          hasPng = true;
          const header = readFileSync(entryPath).subarray(0, 8);
          if (!header.equals(PNG_MAGIC)) {
            errors.push("assets/icon.png: file is not a valid PNG image");
          }
        }
      }
      if (entries.length > 0 && !hasPng) {
        errors.push("assets: should include assets/icon.png for portable icon support");
      }
    }
  }

  // 4. Validate skills/
  const skillsDir = path.join(rootDir, "skills");
  if (!existsSync(skillsDir)) {
    errors.push("skills: skills/ directory is missing");
  } else if (!isContained(realRoot, skillsDir)) {
    errors.push("skills: resolves outside plugin root");
  } else {
    const children = readdirSync(skillsDir, { withFileTypes: true }).filter((d) =>
      d.isDirectory(),
    );
    if (children.length === 0) {
      errors.push("skills: no skill subdirectories found under skills/");
    }

    for (const child of children) {
      const skillFile = path.join(skillsDir, child.name, "SKILL.md");
      if (!existsSync(skillFile)) {
        errors.push(`skills/${child.name}: missing SKILL.md`);
        continue;
      }
      if (!isContained(realRoot, skillFile)) {
        errors.push(`skills/${child.name}/SKILL.md: resolves outside plugin root`);
        continue;
      }

      const content = readFileSync(skillFile, "utf8");
      const parsed = parseFrontmatter(content);
      if (parsed.error) {
        errors.push(`skills/${child.name}/SKILL.md: ${parsed.error}`);
        continue;
      }

      const { fields, body } = parsed;
      const skillName = fields.name;
      if (typeof skillName !== "string" || skillName.length < 1 || skillName.length > 64) {
        errors.push(`skills/${child.name}/SKILL.md: frontmatter "name" must be 1-64 characters`);
      } else {
        if (!SKILL_NAME_RE.test(skillName) || skillName.includes("--")) {
          errors.push(
            `skills/${child.name}/SKILL.md: frontmatter "name" (${skillName}) violates Agent Skills naming rules`,
          );
        }
        if (skillName !== child.name) {
          errors.push(
            `skills/${child.name}/SKILL.md: frontmatter "name" (${skillName}) must match parent directory (${child.name})`,
          );
        }
      }

      const desc = fields.description;
      if (typeof desc !== "string" || desc.trim().length === 0 || desc.length > 1024) {
        errors.push(
          `skills/${child.name}/SKILL.md: frontmatter "description" must be 1-1024 non-empty characters`,
        );
      }

      if (fields.compatibility !== undefined) {
        if (typeof fields.compatibility !== "string" || fields.compatibility.length > 500) {
          errors.push(
            `skills/${child.name}/SKILL.md: frontmatter "compatibility" must be at most 500 characters`,
          );
        }
      }

      if (!body) {
        errors.push(`skills/${child.name}/SKILL.md: body must not be empty`);
      }

      if (primaryMcpUrl) {
        const urls = extractMcpUrls(content);
        if (urls.length === 0) {
          errors.push(
            `skills/${child.name}/SKILL.md: must reference the remote MCP endpoint (${primaryMcpUrl})`,
          );
        } else {
          for (const url of urls) {
            if (url !== primaryMcpUrl) {
              errors.push(
                `skills/${child.name}/SKILL.md: MCP endpoint mismatch (${url} !== ${primaryMcpUrl})`,
              );
            }
          }
        }
      }
    }
  }

  // 5. Check docs/INSTALLATION.md endpoint parity if present
  const installDocPath = path.join(rootDir, "docs", "INSTALLATION.md");
  if (primaryMcpUrl && existsSync(installDocPath)) {
    const installContent = readFileSync(installDocPath, "utf8");
    const docUrls = extractMcpUrls(installContent);
    for (const url of docUrls) {
      if (url !== primaryMcpUrl) {
        errors.push(`docs/INSTALLATION.md: MCP endpoint mismatch (${url} !== ${primaryMcpUrl})`);
      }
    }
  }

  // 6. Optional website skill endpoint parity check
  if (options.websiteSkillPath && primaryMcpUrl) {
    if (!existsSync(options.websiteSkillPath)) {
      errors.push(`website skill not found at ${options.websiteSkillPath}`);
    } else {
      const websiteContent = readFileSync(options.websiteSkillPath, "utf8");
      const websiteUrls = extractMcpUrls(websiteContent);
      if (websiteUrls.length === 0) {
        errors.push(`${options.websiteSkillPath}: no MCP endpoint URL found`);
      } else {
        for (const url of websiteUrls) {
          if (url !== primaryMcpUrl) {
            errors.push(
              `website skill endpoint mismatch (${url} !== ${primaryMcpUrl})`,
            );
          }
        }
      }
    }
  }

  return { ok: errors.length === 0, errors, primaryMcpUrl };
}

function parseCliArgs(argv) {
  const result = { rootDir: REPO_ROOT, websiteSkillPath: null };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--root" && argv[i + 1]) {
      result.rootDir = path.resolve(argv[++i]);
    } else if (argv[i] === "--website-skill" && argv[i + 1]) {
      result.websiteSkillPath = path.resolve(argv[++i]);
    }
  }
  return result;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { rootDir, websiteSkillPath } = parseCliArgs(process.argv.slice(2));
  const { ok, errors, primaryMcpUrl } = validatePlugin(rootDir, { websiteSkillPath });
  if (!ok) {
    console.error("Plugin validation failed:");
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }
  console.log(`Plugin validation passed (${primaryMcpUrl}).`);
}
