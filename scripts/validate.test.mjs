import test from "node:test";
import assert from "node:assert/strict";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
  readFileSync,
  symlinkSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CONTRACT_PATH, REFERENCE_PATH } from "./generate-datasets.mjs";
import { validatePlugin } from "./validate.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");

const TEMPLATE_PLUGIN = readFileSync(path.join(REPO_ROOT, "plugin.json"), "utf8");
const TEMPLATE_MCP = readFileSync(path.join(REPO_ROOT, "mcp.json"), "utf8");
const TEMPLATE_SKILL = readFileSync(
  path.join(REPO_ROOT, "skills", "dataforstartups", "SKILL.md"),
  "utf8",
);
const MINIMAL_PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function makeFixture() {
  const dir = mkdtempSync(path.join(os.tmpdir(), "dfs-plugin-test-"));
  mkdirSync(path.join(dir, "assets"));
  mkdirSync(path.join(dir, "skills", "dataforstartups"), { recursive: true });
  writeFileSync(path.join(dir, "plugin.json"), TEMPLATE_PLUGIN);
  writeFileSync(path.join(dir, "mcp.json"), TEMPLATE_MCP);
  writeFileSync(path.join(dir, "assets", "icon.png"), MINIMAL_PNG);
  writeFileSync(path.join(dir, "skills", "dataforstartups", "SKILL.md"), TEMPLATE_SKILL);
  for (const file of [CONTRACT_PATH, REFERENCE_PATH]) {
    cpSync(path.join(REPO_ROOT, file), path.join(dir, file));
  }
  return dir;
}

test("repository plugin package passes all validation checks", () => {
  const result = validatePlugin(REPO_ROOT);
  assert.equal(result.ok, true, `Expected pass, got errors: ${result.errors.join("; ")}`);
  assert.equal(result.primaryMcpUrl, "https://api.dataforstartups.io/mcp");
});

test("rejects JSON null in plugin.json or mcp.json", () => {
  const dir1 = makeFixture();
  const dir2 = makeFixture();
  try {
    writeFileSync(path.join(dir1, "plugin.json"), "null\n");
    const res1 = validatePlugin(dir1);
    assert.equal(res1.ok, false);
    assert.ok(res1.errors.some((e) => e.includes("plugin.json")));

    writeFileSync(path.join(dir2, "mcp.json"), "null\n");
    const res2 = validatePlugin(dir2);
    assert.equal(res2.ok, false);
    assert.ok(res2.errors.some((e) => e.includes("mcp.json")));
  } finally {
    rmSync(dir1, { recursive: true, force: true });
    rmSync(dir2, { recursive: true, force: true });
  }
});

test("rejects unknown top-level field in plugin.json", () => {
  const dir = makeFixture();
  try {
    const manifest = JSON.parse(readFileSync(path.join(dir, "plugin.json"), "utf8"));
    manifest.unexpectedField = true;
    writeFileSync(path.join(dir, "plugin.json"), JSON.stringify(manifest, null, 2));

    const result = validatePlugin(dir);
    assert.equal(result.ok, false);
    assert.ok(result.errors.some((e) => e.includes("plugin.json")));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("rejects embedded auth token headers in mcp.json", () => {
  const dir = makeFixture();
  try {
    const mcp = JSON.parse(readFileSync(path.join(dir, "mcp.json"), "utf8"));
    mcp.mcpServers.dataforstartups.headers = { Authorization: "Bearer secret-token" };
    writeFileSync(path.join(dir, "mcp.json"), JSON.stringify(mcp, null, 2));

    const result = validatePlugin(dir);
    assert.equal(result.ok, false);
    assert.ok(result.errors.some((e) => e.includes("must not distribute tokens or secrets")));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("rejects non-HTTPS remote MCP URL", () => {
  const dir = makeFixture();
  try {
    const mcp = JSON.parse(readFileSync(path.join(dir, "mcp.json"), "utf8"));
    mcp.mcpServers.dataforstartups.url = "http://api.dataforstartups.io/mcp";
    writeFileSync(path.join(dir, "mcp.json"), JSON.stringify(mcp, null, 2));

    const result = validatePlugin(dir);
    assert.equal(result.ok, false);
    assert.ok(result.errors.some((e) => e.includes("must use https")));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("accepts folded YAML multiline description in SKILL.md frontmatter", () => {
  const dir = makeFixture();
  try {
    const skillPath = path.join(dir, "skills", "dataforstartups", "SKILL.md");
    const content = readFileSync(skillPath, "utf8").replace(
      /^description: .*$/m,
      "description: >\n  Discover verified startup, MCP server, Mac app, and design directories\n  through DataForStartups over MCP.",
    );
    writeFileSync(skillPath, content);

    const result = validatePlugin(dir);
    assert.equal(result.ok, true, `Expected pass, got errors: ${result.errors.join("; ")}`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("rejects malformed YAML indentation and oversized folded descriptions", () => {
  const dir1 = makeFixture();
  const dir2 = makeFixture();
  try {
    const skill1 = path.join(dir1, "skills", "dataforstartups", "SKILL.md");
    writeFileSync(
      skill1,
      readFileSync(skill1, "utf8").replace(
        /^description: .*$/m,
        "description: >\n    first line\n  dedented bad line",
      ),
    );
    const res1 = validatePlugin(dir1);
    assert.equal(res1.ok, false);
    assert.ok(res1.errors.some((e) => e.includes("invalid YAML frontmatter")));

    const skill2 = path.join(dir2, "skills", "dataforstartups", "SKILL.md");
    writeFileSync(
      skill2,
      readFileSync(skill2, "utf8").replace(
        /^description: .*$/m,
        `description: >\n  ${"a".repeat(1024)}`,
      ),
    );
    const res2 = validatePlugin(dir2);
    assert.equal(res2.ok, false);
    assert.ok(res2.errors.some((e) => e.includes("1-1024")));
  } finally {
    rmSync(dir1, { recursive: true, force: true });
    rmSync(dir2, { recursive: true, force: true });
  }
});

test("rejects skill frontmatter name mismatching directory name", () => {
  const dir = makeFixture();
  try {
    const skillPath = path.join(dir, "skills", "dataforstartups", "SKILL.md");
    const content = readFileSync(skillPath, "utf8").replace(
      "name: dataforstartups",
      "name: wrong-name",
    );
    writeFileSync(skillPath, content);

    const result = validatePlugin(dir);
    assert.equal(result.ok, false);
    assert.ok(result.errors.some((e) => e.includes("must match parent directory")));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("rejects MCP endpoint mismatch between mcp.json and SKILL.md", () => {
  const dir = makeFixture();
  try {
    const skillPath = path.join(dir, "skills", "dataforstartups", "SKILL.md");
    const content = readFileSync(skillPath, "utf8").replace(
      "https://api.dataforstartups.io/mcp",
      "https://staging.dataforstartups.io/mcp",
    );
    writeFileSync(skillPath, content);

    const result = validatePlugin(dir);
    assert.equal(result.ok, false);
    assert.ok(result.errors.some((e) => e.includes("MCP endpoint mismatch")));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("rejects MCP endpoint path mismatch such as /mcp/v2 in SKILL.md", () => {
  const dir = makeFixture();
  try {
    const skillPath = path.join(dir, "skills", "dataforstartups", "SKILL.md");
    const content = readFileSync(skillPath, "utf8").replace(
      "https://api.dataforstartups.io/mcp",
      "https://api.dataforstartups.io/mcp/v2",
    );
    writeFileSync(skillPath, content);

    const result = validatePlugin(dir);
    assert.equal(result.ok, false);
    assert.ok(result.errors.some((e) => e.includes("/mcp/v2")));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("rejects symlink escaping plugin root", () => {
  const dir = makeFixture();
  try {
    const outsideFile = path.join(os.tmpdir(), `outside-${Date.now()}.png`);
    writeFileSync(outsideFile, Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    rmSync(path.join(dir, "assets", "icon.png"));
    symlinkSync(outsideFile, path.join(dir, "assets", "icon.png"));

    const result = validatePlugin(dir);
    assert.equal(result.ok, false);
    assert.ok(result.errors.some((e) => e.includes("resolves outside plugin root")));
    rmSync(outsideFile, { force: true });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("checks website skill endpoint parity when websiteSkillPath is provided", () => {
  const dir = makeFixture();
  const websiteSkill = path.join(dir, "website-skill.md");
  try {
    writeFileSync(websiteSkill, "URL: https://other.dataforstartups.io/mcp\n");
    const failResult = validatePlugin(dir, { websiteSkillPath: websiteSkill });
    assert.equal(failResult.ok, false);
    assert.ok(failResult.errors.some((e) => e.includes("website skill endpoint mismatch")));

    writeFileSync(websiteSkill, "URL: https://api.dataforstartups.io/api/v1/mcp\n");
    const prefixFail = validatePlugin(dir, { websiteSkillPath: websiteSkill });
    assert.equal(prefixFail.ok, false);
    assert.ok(prefixFail.errors.some((e) => e.includes("/api/v1/mcp")));

    writeFileSync(websiteSkill, "URL: `https://api.dataforstartups.io/mcp_`\n");
    const typoFail = validatePlugin(dir, { websiteSkillPath: websiteSkill });
    assert.equal(typoFail.ok, false);
    assert.ok(typoFail.errors.some((e) => e.includes("/mcp_")));

    writeFileSync(
      websiteSkill,
      "Guide: https://docs.anthropic.com/en/docs/claude-code/mcp\nURL: **https://api.dataforstartups.io/mcp**\n",
    );
    const boldPass = validatePlugin(dir, { websiteSkillPath: websiteSkill });
    assert.equal(boldPass.ok, true);

    writeFileSync(websiteSkill, "URL: https://api.dataforstartups.io/mcp\n");
    const passResult = validatePlugin(dir, { websiteSkillPath: websiteSkill });
    assert.equal(passResult.ok, true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("rejects non-HTTPS privacyPolicyUrl or termsOfServiceUrl in plugin.json", () => {
  const dir = makeFixture();
  try {
    const manifest = JSON.parse(readFileSync(path.join(dir, "plugin.json"), "utf8"));
    manifest.privacyPolicyUrl = "http://dataforstartups.io/privacy";
    writeFileSync(path.join(dir, "plugin.json"), JSON.stringify(manifest, null, 2));

    const result = validatePlugin(dir);
    assert.equal(result.ok, false);
    assert.ok(result.errors.some((e) => e.includes("privacyPolicyUrl")));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("validates optional hooks.json against Agent Plugins 1.1.0 schema and version parity", () => {
  const dir = makeFixture();
  try {
    writeFileSync(
      path.join(dir, "hooks.json"),
      JSON.stringify(
        {
          $schema: "https://agent-plugins.org/schemas/1.1.0/hooks.schema.json",
          hooks: {
            SessionStart: [{ command: "./scripts/on-start.sh", args: ["--init"] }],
          },
        },
        null,
        2,
      ),
    );
    const passResult = validatePlugin(dir);
    assert.equal(
      passResult.ok,
      true,
      `Expected valid hooks.json to pass, got: ${passResult.errors.join("; ")}`,
    );

    writeFileSync(
      path.join(dir, "hooks.json"),
      JSON.stringify(
        {
          $schema: "https://agent-plugins.org/schemas/1.1.0/hooks.schema.json",
          hooks: { UnknownEvent: [] },
        },
        null,
        2,
      ),
    );
    const invalidResult = validatePlugin(dir);
    assert.equal(invalidResult.ok, false);
    assert.ok(invalidResult.errors.some((e) => e.includes("hooks.json")));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

function editFile(dir, file, edit) {
  const target = path.join(dir, file);
  writeFileSync(target, edit(readFileSync(target, "utf8")));
}

test("rejects a dataset reference that does not match its source", () => {
  const typedByHand = makeFixture();
  const staleAfterUpdate = makeFixture();
  try {
    editFile(typedByHand, REFERENCE_PATH, (text) => text.replace("`dofollow`", "`do_follow`"));
    editFile(staleAfterUpdate, CONTRACT_PATH, (text) => {
      const contract = JSON.parse(text);
      contract.find(({ id }) => id === "ugc-posts").sorts.push("comments");
      return JSON.stringify(contract);
    });
    for (const dir of [typedByHand, staleAfterUpdate]) {
      const { errors } = validatePlugin(dir);
      assert.equal(errors.length, 1, errors.join("; "));
      assert.match(errors[0], /datasets\.md: does not match contract\/datasets\.json/);
    }
  } finally {
    rmSync(typedByHand, { recursive: true, force: true });
    rmSync(staleAfterUpdate, { recursive: true, force: true });
  }
});

test("rejects a contract the reference cannot describe", () => {
  const unknownDataset = makeFixture();
  const splitFamily = makeFixture();
  const editContract = (dir, edit) =>
    editFile(dir, CONTRACT_PATH, (text) => {
      const contract = JSON.parse(text);
      edit(contract);
      return JSON.stringify(contract);
    });
  try {
    editContract(unknownDataset, (contract) => contract.push({ ...contract[0], id: "podcasts" }));
    assert.ok(
      validatePlugin(unknownDataset).errors.some((e) => e.includes('"podcasts" has no family')),
    );

    editContract(splitFamily, (contract) =>
      contract.find(({ id }) => id === "oss-perks").filters.pop(),
    );
    assert.ok(
      validatePlugin(splitFamily).errors.some((e) =>
        e.includes('"oss-perks" and "startup-credits" are both "perk" but differ'),
      ),
    );
  } finally {
    rmSync(unknownDataset, { recursive: true, force: true });
    rmSync(splitFamily, { recursive: true, force: true });
  }
});

test("rejects a SKILL.md that leaves out a dataset", () => {
  const dir = makeFixture();
  try {
    editFile(dir, "skills/dataforstartups/SKILL.md", (text) =>
      text.replace(/^ {2}- `founder-posts`:.*\n/m, ""),
    );
    assert.deepEqual(validatePlugin(dir).errors, [
      "skills/dataforstartups/SKILL.md misses founder-posts, named by contract/datasets.json",
    ]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("rejects symlinks escaping plugin root inside skill references/", () => {
  const dir = makeFixture();
  const outsideFile = path.join(os.tmpdir(), `outside-ref-${Date.now()}.md`);
  try {
    writeFileSync(outsideFile, "# outside\n");
    mkdirSync(path.join(dir, "skills", "dataforstartups", "references"), {
      recursive: true,
    });
    symlinkSync(
      outsideFile,
      path.join(dir, "skills", "dataforstartups", "references", "leak.md"),
    );

    const result = validatePlugin(dir);
    assert.equal(result.ok, false);
    assert.ok(result.errors.some((e) => e.includes("resolves outside plugin root")));
  } finally {
    rmSync(outsideFile, { force: true });
    rmSync(dir, { recursive: true, force: true });
  }
});
