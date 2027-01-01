import {
  closeSync,
  openSync,
  readdirSync,
  readFileSync,
  readSync,
  realpathSync,
  statSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Ajv2020 from "ajv/dist/2020.js";
import { parse as parseYaml } from "yaml";
import { SKILL_PATH, compareIds, skillDatasetIds } from "./check-contract.mjs";
import { CONTRACT_PATH, REFERENCE_PATH, renderReference } from "./generate-datasets.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");
const SCHEMA_DIR = path.join(REPO_ROOT, "schemas", "1.1.0");

const SKILL_NAME_RE = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;
const ICON_FILENAME_RE = /^icon\.(png|svg|webp)$/;
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const SENSITIVE_HEADER_RE =
  /^(authorization|proxy-authorization|cookie|x-api-key|api-key|x-auth-token|x-access-token)$/i;
const SENSITIVE_VALUE_RE =
  /\b(bearer\s+\S+|sk_[a-z0-9_-]{8,}|ghp_[a-z0-9]{10,}|secret[_-]?key)\b/i;
const SCHEMA_VERSION_RE = /^https:\/\/agent-plugins\.org\/schemas\/([^/]+)\//;
const MCP_URL_RE = /(\*\*|__|~~|\*|_|~)?(https?:\/\/[^\s`"'<>)\]]+)/g;
const MCP_PATH_RE = /(^|\/)mcp($|[/_])/;
const TRAILING_PUNCT_RE = /[.,;:]+$/;

let cachedValidators = null;

function getSchemaValidators() {
  if (!cachedValidators) {
    const ajv = new Ajv2020({ allErrors: true, strict: false });
    const pluginSchema = JSON.parse(
      readFileSync(path.join(SCHEMA_DIR, "plugin.schema.json"), "utf8"),
    );
    const mcpSchema = JSON.parse(
      readFileSync(path.join(SCHEMA_DIR, "mcp.schema.json"), "utf8"),
    );
    const hooksSchema = JSON.parse(
      readFileSync(path.join(SCHEMA_DIR, "hooks.schema.json"), "utf8"),
    );
    cachedValidators = {
      validatePluginSchema: ajv.compile(pluginSchema),
      validateMcpSchema: ajv.compile(mcpSchema),
      validateHooksSchema: ajv.compile(hooksSchema),
    };
  }
  return cachedValidators;
}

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

function checkContained(realRoot, targetPath) {
  let realTarget;
  try {
    realTarget = realpathSync(targetPath);
  } catch (err) {
    if (err.code === "ENOENT") {
      return { exists: false, contained: false };
    }
    throw err;
  }
  const rel = path.relative(realRoot, realTarget);
  return {
    exists: true,
    contained: rel !== "" && !rel.startsWith("..") && !path.isAbsolute(rel),
  };
}

function hasPngMagic(filePath) {
  const buf = Buffer.allocUnsafe(8);
  const fd = openSync(filePath, "r");
  try {
    const bytesRead = readSync(fd, buf, 0, 8, 0);
    return bytesRead === 8 && buf.equals(PNG_MAGIC);
  } finally {
    closeSync(fd);
  }
}

function extractSchemaVersion(schemaUrl) {
  if (typeof schemaUrl !== "string") return null;
  const match = schemaUrl.match(SCHEMA_VERSION_RE);
  return match ? match[1] : null;
}

function formatAjvErrors(label, ajvErrors) {
  return (ajvErrors ?? []).map((err) => {
    const loc = err.instancePath ? `${label}${err.instancePath}` : label;
    return `${loc}: ${err.message}`;
  });
}

function parseFrontmatter(content) {
  const normalized = content.includes("\r") ? content.replace(/\r\n/g, "\n") : content;
  if (!normalized.startsWith("---\n")) {
    return { error: "missing YAML frontmatter opening delimiter (---)" };
  }
  const endIdx = normalized.indexOf("\n---\n", 4);
  const eofEndIdx =
    endIdx === -1 && normalized.endsWith("\n---") ? normalized.length - 4 : endIdx;
  if (eofEndIdx === -1) {
    return { error: "missing YAML frontmatter closing delimiter (---)" };
  }

  const yamlBlock = normalized.slice(4, eofEndIdx);
  const body = normalized.slice(eofEndIdx + 5).trim();
  let fields;
  try {
    fields = parseYaml(yamlBlock);
  } catch (err) {
    return { error: `invalid YAML frontmatter (${err.message})` };
  }
  if (!fields || typeof fields !== "object" || Array.isArray(fields)) {
    return { error: "YAML frontmatter must be a mapping" };
  }

  return { fields, body };
}

function getBaseDomain(hostname) {
  const parts = hostname.toLowerCase().split(".");
  return parts.length >= 2 ? parts.slice(-2).join(".") : hostname.toLowerCase();
}

function extractMcpUrls(markdown, baseDomain) {
  const results = new Set();
  for (const match of markdown.matchAll(MCP_URL_RE)) {
    const prefix = match[1] ?? "";
    let cleaned = match[2];
    if (prefix && cleaned.endsWith(prefix)) {
      cleaned = cleaned.slice(0, -prefix.length);
    }
    cleaned = cleaned.replace(TRAILING_PUNCT_RE, "");
    try {
      const parsed = new URL(cleaned);
      if (baseDomain) {
        const host = parsed.hostname.toLowerCase();
        if (host !== baseDomain && !host.endsWith(`.${baseDomain}`)) {
          continue;
        }
      }
      if (MCP_PATH_RE.test(parsed.pathname)) {
        results.add(cleaned);
      }
    } catch {
      // ignore non-URL tokens
    }
  }
  return [...results];
}

function checkTreeContained(realRoot, dirPath, labelPrefix, errors) {
  const entries = readdirSync(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    const entryPath = path.join(dirPath, entry.name);
    const entryLabel = `${labelPrefix}/${entry.name}`;
    const check = checkContained(realRoot, entryPath);
    if (!check.exists || !check.contained) {
      errors.push(`${entryLabel}: resolves outside plugin root`);
      continue;
    }
    if (entry.isDirectory() || (entry.isSymbolicLink() && statSync(entryPath).isDirectory())) {
      checkTreeContained(realRoot, entryPath, entryLabel, errors);
    }
  }
}

/** The dataset reference and the skill must say what contract/datasets.json says. */
function checkDatasets(rootDir, errors) {
  const loaded = loadJson(path.join(rootDir, CONTRACT_PATH), CONTRACT_PATH, errors);
  if (!loaded.ok) return;

  let expected;
  try {
    expected = renderReference(loaded.value);
  } catch (err) {
    errors.push(`${CONTRACT_PATH}: ${err.message}`);
    return;
  }

  const read = (file) => {
    try {
      return readFileSync(path.join(rootDir, file), "utf8");
    } catch (err) {
      if (err.code !== "ENOENT") throw err;
      return undefined;
    }
  };
  if (read(REFERENCE_PATH) !== expected) {
    errors.push(`${REFERENCE_PATH}: does not match ${CONTRACT_PATH}. Run "pnpm generate"`);
  }
  const skill = read(SKILL_PATH);
  // A missing SKILL.md is reported with the other skills.
  if (skill !== undefined) {
    errors.push(
      ...compareIds(
        { name: SKILL_PATH, ids: skillDatasetIds(skill) },
        { name: CONTRACT_PATH, ids: loaded.value.map(({ id }) => id) },
      ),
    );
  }
}

export function validatePlugin(rootDir = REPO_ROOT, options = {}) {
  const errors = [];
  const realRoot = realpathSync(rootDir);
  const { validatePluginSchema, validateMcpSchema, validateHooksSchema } =
    getSchemaValidators();

  // 1. Validate plugin.json
  const pluginJsonPath = path.join(rootDir, "plugin.json");
  const pluginCheck = checkContained(realRoot, pluginJsonPath);
  if (!pluginCheck.exists) {
    errors.push("plugin.json: required manifest file is missing");
    return { ok: false, errors };
  }
  if (!pluginCheck.contained) {
    errors.push("plugin.json: resolves outside plugin root");
  }
  const pluginLoaded = loadJson(pluginJsonPath, "plugin.json", errors);
  const pluginManifest = pluginLoaded.ok ? pluginLoaded.value : undefined;
  if (pluginLoaded.ok && !validatePluginSchema(pluginManifest)) {
    errors.push(...formatAjvErrors("plugin.json", validatePluginSchema.errors));
  }

  if (pluginManifest && typeof pluginManifest === "object" && !Array.isArray(pluginManifest)) {
    for (const urlField of ["privacyPolicyUrl", "termsOfServiceUrl"]) {
      const val = pluginManifest[urlField];
      if (val !== undefined && typeof val === "string") {
        try {
          const parsed = new URL(val);
          if (parsed.protocol !== "https:") {
            errors.push(`plugin.json/${urlField}: must use https (${val})`);
          }
          if (parsed.username || parsed.password) {
            errors.push(`plugin.json/${urlField}: must not contain userinfo`);
          }
        } catch {
          errors.push(`plugin.json/${urlField}: is not a valid absolute URL`);
        }
      }
    }
  }

  // 2. Validate mcp.json
  const mcpJsonPath = path.join(rootDir, "mcp.json");
  let primaryMcpUrl = null;
  let primaryBaseDomain = null;
  const mcpCheck = checkContained(realRoot, mcpJsonPath);
  if (!mcpCheck.exists) {
    errors.push("mcp.json: expected remote MCP configuration file is missing");
  } else {
    if (!mcpCheck.contained) {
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
              if (
                parsed.protocol !== "https:" &&
                !(parsed.protocol === "http:" && isLoopback)
              ) {
                errors.push(
                  `mcp.json: server "${serverName}" non-loopback url must use https (${server.url})`,
                );
              }
              if (parsed.username || parsed.password) {
                errors.push(
                  `mcp.json: server "${serverName}" url must not contain userinfo`,
                );
              }
              if (parsed.hash) {
                errors.push(
                  `mcp.json: server "${serverName}" url must not contain a fragment`,
                );
              }
              if (serverName === "dataforstartups" || !primaryMcpUrl) {
                primaryMcpUrl = server.url;
                primaryBaseDomain = getBaseDomain(parsed.hostname);
              }
            } catch {
              errors.push(
                `mcp.json: server "${serverName}" url is not a valid absolute URL`,
              );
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
                if (
                  SENSITIVE_HEADER_RE.test(headerName) ||
                  SENSITIVE_VALUE_RE.test(String(headerVal))
                ) {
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

  // 2b. Validate optional hooks.json
  const hooksJsonPath = path.join(rootDir, "hooks.json");
  const hooksCheck = checkContained(realRoot, hooksJsonPath);
  if (hooksCheck.exists) {
    if (!hooksCheck.contained) {
      errors.push("hooks.json: resolves outside plugin root");
    } else {
      const hooksLoaded = loadJson(hooksJsonPath, "hooks.json", errors);
      if (hooksLoaded.ok) {
        const hooksConfig = hooksLoaded.value;
        if (!validateHooksSchema(hooksConfig)) {
          errors.push(...formatAjvErrors("hooks.json", validateHooksSchema.errors));
        }
        if (hooksConfig && typeof hooksConfig === "object" && !Array.isArray(hooksConfig)) {
          const pluginVer = extractSchemaVersion(pluginManifest?.$schema);
          const hooksVer = extractSchemaVersion(hooksConfig.$schema);
          if (pluginVer && hooksVer && pluginVer !== hooksVer) {
            errors.push(
              `hooks.json: $schema version (${hooksVer}) does not match plugin.json (${pluginVer})`,
            );
          }
        }
      }
    }
  }

  // 3. Validate portable assets/
  const assetsDir = path.join(rootDir, "assets");
  const assetsCheck = checkContained(realRoot, assetsDir);
  if (assetsCheck.exists) {
    if (!assetsCheck.contained) {
      errors.push("assets: resolves outside plugin root");
    } else {
      const entries = readdirSync(assetsDir, { withFileTypes: true });
      let hasPng = false;
      for (const entry of entries) {
        const entryPath = path.join(assetsDir, entry.name);
        if (entry.isSymbolicLink()) {
          if (!checkContained(realRoot, entryPath).contained) {
            errors.push(`assets/${entry.name}: resolves outside plugin root`);
            continue;
          }
          if (statSync(entryPath).isDirectory()) {
            errors.push(`assets/${entry.name}: subdirectories are not permitted in assets/`);
            continue;
          }
        } else if (entry.isDirectory()) {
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
          if (!hasPngMagic(entryPath)) {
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
  const skillsCheck = checkContained(realRoot, skillsDir);
  if (!skillsCheck.exists) {
    errors.push("skills: skills/ directory is missing");
  } else if (!skillsCheck.contained) {
    errors.push("skills: resolves outside plugin root");
  } else {
    const children = readdirSync(skillsDir, { withFileTypes: true }).filter((d) =>
      d.isDirectory(),
    );
    if (children.length === 0) {
      errors.push("skills: no skill subdirectories found under skills/");
    }

    for (const child of children) {
      const skillDir = path.join(skillsDir, child.name);
      const skillFile = path.join(skillDir, "SKILL.md");
      const skillCheck = checkContained(realRoot, skillFile);
      if (!skillCheck.exists) {
        errors.push(`skills/${child.name}: missing SKILL.md`);
        continue;
      }
      if (!skillCheck.contained) {
        errors.push(`skills/${child.name}/SKILL.md: resolves outside plugin root`);
        continue;
      }
      checkTreeContained(realRoot, skillDir, `skills/${child.name}`, errors);

      const content = readFileSync(skillFile, "utf8");
      const parsed = parseFrontmatter(content);
      if (parsed.error) {
        errors.push(`skills/${child.name}/SKILL.md: ${parsed.error}`);
        continue;
      }

      const { fields, body } = parsed;
      const skillName = fields.name;
      if (typeof skillName !== "string" || skillName.length < 1 || skillName.length > 64) {
        errors.push(
          `skills/${child.name}/SKILL.md: frontmatter "name" must be 1-64 characters`,
        );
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
        if (
          typeof fields.compatibility !== "string" ||
          fields.compatibility.length > 500
        ) {
          errors.push(
            `skills/${child.name}/SKILL.md: frontmatter "compatibility" must be at most 500 characters`,
          );
        }
      }

      if (!body) {
        errors.push(`skills/${child.name}/SKILL.md: body must not be empty`);
      }

      if (primaryMcpUrl) {
        const urls = extractMcpUrls(content, primaryBaseDomain);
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
  if (primaryMcpUrl) {
    const installDocPath = path.join(rootDir, "docs", "INSTALLATION.md");
    try {
      const installContent = readFileSync(installDocPath, "utf8");
      const docUrls = extractMcpUrls(installContent, primaryBaseDomain);
      for (const url of docUrls) {
        if (url !== primaryMcpUrl) {
          errors.push(
            `docs/INSTALLATION.md: MCP endpoint mismatch (${url} !== ${primaryMcpUrl})`,
          );
        }
      }
    } catch (err) {
      if (err.code !== "ENOENT") throw err;
    }
  }

  // 6. Optional website skill endpoint parity check
  if (options.websiteSkillPath && primaryMcpUrl) {
    let websiteContent;
    try {
      websiteContent = readFileSync(options.websiteSkillPath, "utf8");
    } catch (err) {
      if (err.code === "ENOENT") {
        errors.push(`website skill not found at ${options.websiteSkillPath}`);
      } else {
        throw err;
      }
    }
    if (websiteContent !== undefined) {
      const websiteUrls = extractMcpUrls(websiteContent, primaryBaseDomain);
      if (websiteUrls.length === 0) {
        errors.push(`${options.websiteSkillPath}: no MCP endpoint URL found`);
      } else {
        for (const url of websiteUrls) {
          if (url !== primaryMcpUrl) {
            errors.push(`website skill endpoint mismatch (${url} !== ${primaryMcpUrl})`);
          }
        }
      }
    }
  }

  // 7. Dataset facts
  checkDatasets(rootDir, errors);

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
