---
name: dataforstartups
description: Query verified startup, MCP server, Mac app, and design directories, X launches, startup credits, and open-source perks through DataForStartups over MCP. Use when the user says "Set up https://dataforstartups.io/skill.md", asks where to list or submit a startup, Mac app, design tool, or MCP server, asks for startup credits, open-source perks, or X launch benchmarks, or asks to query or export a DataForStartups dataset.
license: MIT
metadata:
  author: dataforstartups
  version: "0.2.0"
---

# DataForStartups

DataForStartups serves 7 growth datasets for founders through one remote MCP server:

- server name: `dataforstartups`
- URL: `https://api.dataforstartups.io/mcp`
- transport: `streamable-http`
- authorization: OAuth 2.0 PKCE in the browser at `https://app.dataforstartups.io` (for REST API or CLI usage, users can also create self-serve API tokens at `https://app.dataforstartups.io/account`)
- docs: `https://dataforstartups.io/docs`

Datasets (3 schema families):

- **Directories (`directory` schema)**:
  - `startup-directories`: launch platforms, directories, review sites, communities, newsletters, tech press, marketplaces
  - `mcp-directories`: Official MCP Registry, MCP directories, awesome lists, AI apps with connector directories
  - `design-directories`: design tool directories, Figma/Framer plugin marketplaces, site galleries, link roundups, launch platforms
  - `mac-app-directories`: Mac software catalogs, alternatives sites, awesome lists, menu-bar directories, launch platforms, marketplaces
- **Perks (`perk` schema)**:
  - `startup-credits`: cloud, AI, devtools, and SaaS credit programs for startups with dollar values, eligibility, and partner requirements
  - `oss-perks`: free tools, hosting, CI/CD, AI coding plans, security scanners, and grants for open-source projects and maintainers
- **X launches (`x_launch` schema)**:
  - `x-launches`: high-performing startup and AI launch posts on X with engagement metrics, opening hook types, and video breakdowns

When installed as the full Agent Plugin package, see [`references/datasets.md`](./references/datasets.md) for full field schemas, filter keys, enum values, and sort fields across all 3 families. When reading `SKILL.md` standalone (for example from `https://dataforstartups.io/skill.md`), call `describe_dataset` for exact filter keys/enums or see `https://dataforstartups.io/docs/schemas` (directories sort by `name`, `last_verified`, `domain_rating`, `monthly_visits`; perks sort by `value_usd`, `provider`, `last_verified`; `x-launches` sorts by `likes`, `views`, `posted_on`, `bookmarks`, `vs_usual`).

Plans (`https://dataforstartups.io/pricing`):

- **Free**: all 7 datasets, up to 25 rows per dataset, no `export_dataset`. Works without paying.
- **Founder, Team, and Lifetime**: full datasets, unlimited queries, CSV and JSON exports. Checkout is run by Dodo Payments and opens from the Billing page of the dashboard or from the `checkout_url` in a `payment_required` error.

## 1. Discovery workflow

Follow this workflow whenever a user wants to find places to list a product, claim credits/perks, or study X launches:

1. **Gather context**: If the user has not already told you, ask for their **product category** (e.g., startup/SaaS, Mac app, design tool, MCP server, open-source project) and **target audience** or eligibility (commercial vs open-source, backed by an accelerator or bootstrapped, remote vs local for MCP servers). Ask briefly about constraints that affect filtering (free only, dofollow links, submission method, no backlink requirement, no partner requirement).
2. **Select dataset(s) and verify filters**: Map the goal to one or more datasets from `list_datasets`. Call `describe_dataset` before using any filter key or enum value you are unsure of.
3. **Query matching rows**: Call `query_dataset` (or `query_directories` for directory datasets) with matching filters. For directories, prefer `status: "live"` unless the user asks for `paused` or `dead` entries. Page with `next_cursor` within the account's plan limits.
4. **Present facts separately from recommendations**: For each returned item, clearly separate:
   - **Returned facts**: values directly from the tool output (for directories: `name`, `submit_url`, `kind`, `submit_via`, `cost`, `price_usd`, `link_rel`, `requires_backlink`, `requirements`, `status`, `last_verified`, `domain_rating`, `monthly_visits`, `notes`; for perks: `provider`, `program`, `apply_url` or `url`, `category`, `perk_type`, `value_usd`, `value_text`, `requires_partner`, `eligibility`, `last_verified`; for X launches: author/product, metrics, hook type, post link).
   - **Recommendation**: why this item fits the user's product and audience, and any suggested order of execution.
5. **Never claim a submission or application happened**: Finding a directory or perk only discovers where to submit or apply. Never say or imply that a product was submitted, listed, applied, or queued just because a row was returned. Always hand the user the `submit_url` / `apply_url` and method so they can submit or ask for help drafting copy.

## 2. Connect and authorize (if not already connected)

If a server named `dataforstartups` is already configured (for example, via this Agent Plugin's `mcp.json` in an Agent Plugins v1.1.0 client such as VS Code, Cursor, GitHub Copilot, Codex, Kiro, Hermes Agent, or OpenClaw), skip straight to **Authorize** or call `list_datasets` to verify the connection.

### Add the MCP server

Identify the client you are running in. If you cannot tell, ask the user.

- **Claude Code**:

  ```bash
  claude mcp add --transport http dataforstartups https://api.dataforstartups.io/mcp
  ```

- **Codex**: add this block to `~/.codex/config.toml`, keeping the rest of the file:

  ```toml
  [mcp_servers.dataforstartups]
  url = "https://api.dataforstartups.io/mcp"
  ```

- **Cursor / Kiro**: install this Agent Plugin directory directly, or merge into `mcpServers` in `.cursor/mcp.json` or `.kiro/settings/mcp.json` without overwriting other servers:

  ```json
  {
    "mcpServers": {
      "dataforstartups": {
        "url": "https://api.dataforstartups.io/mcp"
      }
    }
  }
  ```

- **VS Code / GitHub Copilot**: install this Agent Plugin directory directly, or merge into `servers` in `.vscode/mcp.json` without overwriting other servers:

  ```json
  {
    "servers": {
      "dataforstartups": {
        "type": "http",
        "url": "https://api.dataforstartups.io/mcp"
      }
    }
  }
  ```

- **Other MCP clients**: register a remote server named `dataforstartups` at `https://api.dataforstartups.io/mcp` with `streamable-http` transport. The client handles OAuth.

### Authorize

Tell the user before the flow starts: "A browser window will open. Sign in at app.dataforstartups.io, then come back here."

- **Claude Code**: ask the user to run `/mcp`, select `dataforstartups`, and authenticate. If the server is not listed, ask them to restart Claude Code first.
- **Codex**: run `codex mcp login dataforstartups`. Ask the user to restart Codex if the server does not load.
- **Cursor / Kiro / VS Code**: open the client's MCP settings, find `dataforstartups`, and sign in via the browser.
- **Other clients**: the first tool call opens the browser.

Wait for the user to confirm they finished in the browser.

### Verify

Call `list_datasets`. Success returns all 7 datasets: `startup-directories`, `mcp-directories`, `design-directories`, `mac-app-directories`, `x-launches`, `startup-credits`, and `oss-perks`. Report the dataset IDs and titles to the user, then start the discovery workflow.

On `unauthorized` or `payment_required`, follow **Errors** below.

## 3. Tools

- `list_datasets()` returns `[{ id, title, description, fields, updated_at }]`.
- `describe_dataset({ dataset })` returns each field with its type, enum values, and description. Call it before building filters you are unsure of.
- `query_dataset({ dataset, filters?, sort?, limit?, cursor? })` returns `{ rows, next_cursor }` for **any** dataset (`startup-directories`, `mcp-directories`, `design-directories`, `mac-app-directories`, `x-launches`, `startup-credits`, `oss-perks`).
  - `limit`: default 25, maximum 100. Pass `next_cursor` as `cursor` for the next page; `null` means the last page.
  - On the Free plan, a query that needs more than 25 rows of a dataset returns `payment_required`.
- `query_directories({ dataset, filters?, sort?, limit?, cursor? })` returns `{ rows, next_cursor }` for directory datasets (alias scoped to the `directory` schema).
- `export_dataset({ dataset, format: "csv" | "json", filters? })` returns `{ url, expires_at }`. The link is valid for one hour. Give the user the link, or download the file right away if they asked for a file. Exports need a paid plan; on Free this returns `payment_required`.

### Dataset-specific guidance

- **Order for `mcp-directories`**: registry first. Query `kind: "registry"` and start with the Official MCP Registry (`submit_via: "cli"`), then other registries, then `directory`, `github_list`, and `ai_app` rows. Check `requirements` against the user's server type (remote or local) before recommending a row.
- **Order for `startup-credits` / `oss-perks`**: sort by `value_usd` when the user wants highest-value credits, and filter `requires_partner: false` if they are bootstrapped without an accelerator/VC partner.
- **Query vs export**: Use `export_dataset` when the user wants a file, a spreadsheet, or every row. Use `query_dataset` for answers in chat. On the Free plan, answer from the first 25 rows and tell the user that exports and more rows need a paid plan.

## 4. Errors

- `unauthorized`: no valid token. The client re-runs OAuth. Tell the user a browser window will open to sign in; in Claude Code ask them to run `/mcp` and authenticate `dataforstartups`; in Codex run `codex mcp login dataforstartups`. Retry after they confirm.
- `payment_required`: the call needs a paid plan and the account is on Free (more than 25 rows of a dataset, or any `export_dataset` call). Show the user the `checkout_url` from the error as a link, say the plans are at `https://dataforstartups.io/pricing` and checkout runs through Dodo Payments, and retry after they confirm they upgraded. Never retry in a loop. If they stay on Free, keep working within 25 rows per dataset.
- `not_found`: unknown dataset id. Call `list_datasets` and use an id it returns.
- `invalid_filter`: a filter key or enum value the dataset does not accept, often a `kind` or `category` from another dataset. Call `describe_dataset` and fix the filter.

## 5. Grounding rules

- Never invent rows, directories, perks, launch posts, prices, or link types. Report only what the tools returned. If a query returns no rows, say so.
- Distinguish returned facts from your recommendations. Label or structure them so the user can tell what came from the dataset versus your advice.
- Never claim a submission or perk application happened just because a row was found.
- Cite `last_verified` for every directory or perk you recommend, such as "verified 2026-12-21".
- Prefer directory rows with `status: "live"`. Mention `paused` or `dead` rows only when the user asks, and label them.
- Show `submit_url` (or `apply_url` / `url` for perks) and `requirements` / `eligibility` when non-null.
- When `link_rel` is `unknown`, say the link type is unknown; do not guess.
- When `requires_backlink` is `true`, tell the user the listing asks for a link back to the directory.
- Describe `price_usd` as the cheapest paid option, not the only price.
