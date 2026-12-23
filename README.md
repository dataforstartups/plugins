# DataForStartups Agent Plugin

Portable [Agent Plugins v1.1.0](https://agent-plugins.org/specification) package for [DataForStartups](https://dataforstartups.io). Bundles the remote Streamable HTTP MCP server configuration and the canonical skill covering all 7 DataForStartups datasets (startup, MCP server, Mac app, and design directories, X launches, startup credits, and open-source perks).

## Package layout

```text
.
├── plugin.json                     # Agent Plugins 1.1.0 manifest (with privacy & terms URLs)
├── mcp.json                        # Remote Streamable HTTP MCP endpoint (no secrets)
├── assets/
│   ├── icon.png                    # 512x512 portable PNG icon
│   └── icon.svg                    # Vector icon
├── skills/
│   └── dataforstartups/
│       ├── SKILL.md                # Canonical Agent Skill
│       └── references/
│           └── datasets.md         # Schema, filter, enum, and sort reference (3 families)
├── schemas/1.1.0/                  # Official Agent Plugins 1.1.0 JSON Schemas (plugin, mcp, hooks)
├── scripts/
│   ├── validate.mjs                # Manifest, MCP, hooks, skill, asset, containment, and parity checks
│   └── validate.test.mjs           # Validation test suite
└── docs/
    ├── IMPLEMENTATION.md           # Implementation plan
    ├── INSTALLATION.md             # Compatible client setup and verification steps
    └── RELEASE.md                  # Distribution and tagged-release skill publishing checklist
```

## Remote MCP endpoint

- Server name: `dataforstartups`
- Transport: `streamable-http`
- Endpoint: `https://api.dataforstartups.io/mcp`
- Authorization: OAuth in the browser at `https://app.dataforstartups.io` (no tokens or client secrets are distributed in this package)

## Installation

See [`docs/INSTALLATION.md`](./docs/INSTALLATION.md) for client-specific setup steps. Packaging this repository conforms to the portable Agent Plugins format; it does not publish the plugin to client marketplaces.

## Validation

```bash
pnpm install
pnpm validate
pnpm test
```

To verify endpoint parity against a local checkout of the website skill:

```bash
pnpm validate -- --website-skill /path/to/apps/website/skills/dataforstartups/SKILL.md
```

## Releases

See [`docs/RELEASE.md`](./docs/RELEASE.md). Tagged releases publish the canonical `skills/dataforstartups/SKILL.md` as a release asset so the website consumes a single source of truth instead of maintaining a separate editable copy.

## License

[MIT](./LICENSE)
