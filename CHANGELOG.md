# Changelog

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
