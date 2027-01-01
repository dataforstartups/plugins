# DataForStartups Agent Plugin

Portable [Agent Plugins v1.1.0](https://agent-plugins.org/specification) package for [DataForStartups](https://dataforstartups.io). It holds the settings of the remote MCP server and a skill that covers all 11 datasets: startup, MCP server, Mac app, and design directories, startup credits, open-source perks, angel investors, ambassador programs, X launches, founder posts, and UGC posts.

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
│           └── datasets.md         # Every field, filter, value, and sort (7 families, generated)
├── contract/
│   └── datasets.json               # Source of references/datasets.md
├── schemas/1.1.0/                  # Official Agent Plugins 1.1.0 JSON Schemas (plugin, mcp, hooks)
├── scripts/
│   ├── generate-datasets.mjs       # Writes references/datasets.md from contract/datasets.json
│   ├── check-contract.mjs          # Compares the dataset ids with the live website and API
│   ├── check-contract.test.mjs     # Tests of that comparison
│   ├── validate.mjs                # Manifest, MCP, hooks, skill, dataset, asset, containment, and parity checks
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

The plugin is not in any client marketplace yet. Get it from GitHub and point your client at the folder:

```bash
git clone https://github.com/dataforstartups/plugins.git dataforstartups-plugin
```

See [`docs/INSTALLATION.md`](./docs/INSTALLATION.md) for the steps of each client, and for adding only the MCP server.

## Plans

| Plan | Rows a month | Founder posts and UGC posts | CSV and JSON exports |
| --- | --- | --- | --- |
| Free | 300 | 25 rows each | No |
| Founder, Lifetime | 3,000 | All | Yes |
| Team | 10,000, shared | All | Yes |

Every row sent counts, a repeated one too. An export link works for 15 minutes and 3 downloads. See [pricing](https://dataforstartups.io/pricing).

## Validation

```bash
pnpm install
pnpm validate
pnpm test
```

`references/datasets.md` is generated. To change it, update `contract/datasets.json` and run `pnpm generate`. `pnpm validate` fails when the two differ.

To check that the plugin names the same datasets as the live website and API (needs a network connection; GitHub runs it every day):

```bash
pnpm check-contract
```

To verify endpoint parity against a local checkout of the website skill:

```bash
pnpm validate -- --website-skill /path/to/apps/website/skills/dataforstartups/SKILL.md
```

## Releases

See [`docs/RELEASE.md`](./docs/RELEASE.md). A tagged release publishes `skills/dataforstartups/SKILL.md` and a plugin tarball as release assets.

## License

[MIT](./LICENSE)
