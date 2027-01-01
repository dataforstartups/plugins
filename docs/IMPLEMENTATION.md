# DataForStartups plugin implementation plan

## Portable package

Follow the [Agent Plugins specification](https://agent-plugins.org/specification). Put `plugin.json` at the package root and declare the supported standard version. Use `mcp.json` for the published remote MCP endpoint. Do not distribute tokens or client secrets.

Keep workflow instructions under `skills/<name>/SKILL.md`. Start with directory discovery: ask for product category and audience, query matching directories, and explain why each result fits. Distinguish returned facts from recommendations. Never claim a submission happened just because a directory was found.

## Distribution checks

Validate manifests against the standard schemas. Install the package in each target client before listing support. Check discovery, browser sign-in, a successful search and a denied export. Document client-specific installation steps separately; packaging does not publish the plugin to marketplaces.

The website still has its own copy of the skill at `https://dataforstartups.io/skill.md`. The goal is to publish it from a tagged release instead of keeping two copies. Until then, a daily check fails when the two name different datasets, and `pnpm validate -- --website-skill <path>` compares their endpoints.

## Dataset facts

`contract/datasets.json` holds the fields, filters, allowed values and sorts of every dataset. `references/datasets.md` is generated from it and never edited by hand.
