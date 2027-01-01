# Changelog

## 0.3.1

- Match the fields the API returns.

## 0.3.0

- Cover all 11 datasets. New: `ambassador-programs`, `founder-posts`, `ugc-posts` and `angel-investors`.
- Correct the plans: Free has 300 rows a month, Founder and Lifetime 3,000, Team 10,000. Every row sent counts. Free gets 25 rows each of `founder-posts` and `ugc-posts`, and no exports.
- Correct exports: a link works for 15 minutes and 3 downloads.
- Add the errors `row_limit_reached`, `rate_limited` and `insufficient_scope`.
- List the filters and sorts of every dataset in the skill, and link to https://dataforstartups.io/docs/apis instead of a page that does not exist.
- Generate `references/datasets.md` from `contract/datasets.json` with `pnpm generate`. `pnpm validate` fails when they differ, or when the skill leaves out a dataset.
- Check every day that the plugin names the same datasets as the website and the API (`pnpm check-contract`).

## 0.2.0

- Complete Agent Plugins v1.1.0 manifest metadata in `plugin.json` (`privacyPolicyUrl`, `termsOfServiceUrl`, updated 7-dataset description and keywords).
- Bundle official `schemas/1.1.0/hooks.schema.json` alongside `plugin.schema.json` and `mcp.schema.json`, and validate optional `hooks.json`, HTTPS manifest URLs, and recursive skill tree containment in `scripts/validate.mjs`.
- Update `skills/dataforstartups/SKILL.md` and add `skills/dataforstartups/references/datasets.md` covering all 7 live datasets (`startup-directories`, `mcp-directories`, `design-directories`, `mac-app-directories`, `x-launches`, `startup-credits`, `oss-perks`), all 5 MCP tools (`list_datasets`, `describe_dataset`, `query_dataset`, `query_directories`, `export_dataset`), and OAuth + API token auth.
- Update `docs/INSTALLATION.md` for all Agent Plugins v1.1.0 compatible clients (VS Code, Cursor, GitHub Copilot, ChatGPT & Codex, Kiro, Claude Code, Hermes Agent, OpenClaw).

## 0.1.0

- Add Agent Plugins v1.1.0 root manifest (`plugin.json`) and remote Streamable HTTP MCP config (`mcp.json`) targeting `https://api.dataforstartups.io/mcp` with no embedded secrets.
- Add portable plugin icons (`assets/icon.png` and `assets/icon.svg`).
- Add canonical `skills/dataforstartups/SKILL.md` with directory discovery workflow, fact/recommendation separation, non-submission rule, MCP tool reference, and error handling.
- Add offline Agent Plugins 1.1.0 JSON Schema validation script, test suite, client installation docs, release checklist, and GitHub Actions CI/release workflows.
