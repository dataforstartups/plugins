---
name: dataforstartups
description: Discover verified startup, MCP server, Mac app, and design directories through DataForStartups over MCP. Use when the user says "Set up https://dataforstartups.io/skill.md", asks where to list or submit a startup, Mac app, design tool, or MCP server (directories, registries, galleries, plugin and connector marketplaces, awesome lists, launch platforms, review sites, communities, press, backlinks), or asks to query or export a DataForStartups dataset.
license: MIT
metadata:
  author: dataforstartups
  version: "0.1.0"
---

# DataForStartups

DataForStartups serves growth datasets for founders through one remote MCP server:

- server name: `dataforstartups`
- URL: `https://api.dataforstartups.io/mcp`
- transport: streamable HTTP, authorization: OAuth in the browser
- datasets:
  - `mac-app-directories`: where a Mac app can be listed (catalogs, alternatives sites, awesome lists, menu-bar app directories, launch platforms, marketplaces)
  - `design-directories`: where a design tool can be listed (tool directories, Figma and Framer plugin marketplaces, site galleries, link roundups, launch platforms)
  - `mcp-directories`: where an MCP server can be listed (the official MCP Registry and other registries, MCP directories, awesome lists, AI apps with connector directories)
  - `startup-directories`: where any startup can be submitted (launch platforms, directories, review sites, communities, newsletters, tech press)

The user signs in at https://app.dataforstartups.io. There is no API key. Docs: https://dataforstartups.io/docs

Plans (https://dataforstartups.io/pricing):

- Free: all four datasets, up to 25 rows per dataset, no `export_dataset`. Works without paying.
- Founder, Team, and Lifetime: full datasets, unlimited queries, CSV and JSON exports. Checkout is run by Dodo Payments and opens from the Billing page of the dashboard or from the `checkout_url` in a `payment_required` error.

## 1. Directory discovery workflow

Follow this workflow whenever a user wants to find places to list or submit a product:

1. **Gather context**: If the user has not already told you, ask for their **product category** (e.g., Mac app, design tool, MCP server, SaaS/startup) and **target audience** (who uses it, pricing model, open-source vs commercial, remote vs local for MCP servers). Ask briefly about any constraints that affect filtering (free only, dofollow links, submission method, no backlink requirement).
2. **Select dataset(s) and verify filters**: Map the product category to one or more datasets from `list_datasets`. Call `describe_dataset` before using any filter key or enum value you are unsure of.
3. **Query matching directories**: Call `query_directories` with matching filters, preferring `status: "live"` unless the user asks for `paused` or `dead` entries. Page with `next_cursor` within the account's plan limits.
4. **Present facts separately from recommendations**: For each directory, clearly separate:
   - **Returned facts**: values directly from the tool output (`name`, `submit_url`, `kind`, `submit_via`, `cost`, `price_usd`, `link_rel`, `requires_backlink`, `requirements`, `status`, `last_verified`, `notes`).
   - **Recommendation**: why this directory fits the user's product category and target audience, and any suggested submission order.
5. **Never claim a submission happened**: Finding a directory only discovers where to submit. Never say or imply that a product was submitted, listed, or queued just because a directory was returned. Always hand the user the `submit_url` and `submit_via` method so they can submit or explicitly ask for help preparing submission copy.

## 2. Connect and authorize (if not already connected)

If a server named `dataforstartups` is already configured (for example, via this Agent Plugin's `mcp.json`), skip straight to **Authorize** or call `list_datasets` to verify the connection.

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

- **Cursor**: merge into `mcpServers` in `.cursor/mcp.json` (project) or `~/.cursor/mcp.json` (global) without overwriting other servers:

  ```json
  {
    "mcpServers": {
      "dataforstartups": {
        "url": "https://api.dataforstartups.io/mcp"
      }
    }
  }
  ```

- **Other MCP clients**: register a remote server named `dataforstartups` at `https://api.dataforstartups.io/mcp` with streamable HTTP transport. The client handles OAuth.

### Authorize

Tell the user before the flow starts: "A browser window will open. Sign in at app.dataforstartups.io, then come back here."

- **Claude Code**: ask the user to run `/mcp`, select `dataforstartups`, and authenticate. If the server is not listed, ask them to restart Claude Code first.
- **Codex**: run `codex mcp login dataforstartups`. Ask the user to restart Codex if the server does not load.
- **Cursor**: ask the user to open Cursor Settings, find `dataforstartups` in the MCP server list, and log in.
- **Other clients**: the first tool call opens the browser.

Wait for the user to confirm they finished in the browser.

### Verify

Call `list_datasets`. Success returns `mac-app-directories`, `design-directories`, `mcp-directories`, and `startup-directories`. Report the dataset IDs and titles to the user, then start the directory discovery workflow.

On `unauthorized` or `payment_required`, follow **Errors** below.

## 3. Tools

- `list_datasets()` returns `[{ id, title, description, fields, updated_at }]`.
- `describe_dataset({ dataset })` returns each field with its type, enum values, and description. Call it before building filters you are unsure of.
- `query_directories({ dataset, filters?, sort?, limit?, cursor? })` returns `{ rows, next_cursor }`.
  - `filters` keys: `kind`, `cost`, `link_rel`, `submit_via`, `requires_backlink` (boolean), `status`, `verified_after` (ISO date).
  - `sort`: `name` or `last_verified`.
  - `limit`: default 25, maximum 100. Pass `next_cursor` as `cursor` for the next page; `null` means the last page.
  - On the Free plan, a query that needs more than 25 rows of a dataset returns `payment_required`.
- `export_dataset({ dataset, format: "csv" | "json", filters? })` returns `{ url, expires_at }`. The link is valid for one hour. Give the user the link, or download the file right away if they asked for a file. Exports need a paid plan; on Free this returns `payment_required`.

### Filter mapping

| User says | Filter |
| --- | --- |
| free | `cost: "free"` |
| dofollow links, backlinks that count | `link_rel: "dofollow"` |
| through a form | `submit_via: "form"` |
| through a pull request, awesome lists | `submit_via: "pull_request"` or `kind: "github_list"` |
| no backlink, no badge on my site | `requires_backlink: false` |
| still active, open for submissions | `status: "live"` |
| checked recently, since a date | `verified_after: "<ISO date>"` |

### Kinds per dataset

- `mac-app-directories`: `software_catalog`, `alternatives`, `github_list`, `menu_bar`, `launch_platform`, `marketplace`
- `design-directories`: `tool_directory`, `plugin_marketplace`, `site_gallery`, `link_roundup`, `launch_platform`
- `mcp-directories`: `registry`, `directory`, `github_list`, `ai_app`. Server type limits ("remote servers only", "local servers only") are in `requirements`.
- `startup-directories`: `launch_platform`, `directory`, `review_site`, `community`, `newsletter`, `press`, `marketplace`

`submit_via` values: `form`, `pull_request`, `issue` (open a GitHub issue), `cli` (publish with a command, such as `mcp-publisher publish`), `email`, `launch`, `application`, `account`.

### Dataset-specific guidance

- **Order for `mcp-directories`**: registry first. Query `kind: "registry"` and start with the Official MCP Registry (`submit_via: "cli"`), then the other registries, then `directory`, `github_list`, and `ai_app` rows. Check `requirements` against the user's server type (remote or local) before recommending a row.
- **Query vs export**: Use `export_dataset` when the user wants a file, a spreadsheet, or every row. Use `query_directories` for answers in chat. On the Free plan, answer from the first 25 rows with `query_directories` and tell the user that exports and more rows need a paid plan.

Row fields (16): `id`, `name`, `url`, `submit_url`, `dataset`, `kind`, `submit_via`, `cost`, `price_usd`, `link_rel`, `requires_account`, `requires_backlink`, `requirements`, `status`, `last_verified`, `notes`.

## 4. Errors

- `unauthorized`: no valid token. The client re-runs OAuth. Tell the user a browser window will open to sign in; in Claude Code ask them to run `/mcp` and authenticate `dataforstartups`; in Codex run `codex mcp login dataforstartups`. Retry after they confirm.
- `payment_required`: the call needs a paid plan and the account is on Free (more than 25 rows of a dataset, or any `export_dataset` call). Show the user the `checkout_url` from the error as a link, say the plans are at https://dataforstartups.io/pricing and checkout runs through Dodo Payments, and retry after they confirm they upgraded. Never retry in a loop. If they stay on Free, keep working within 25 rows per dataset.
- `not_found`: unknown dataset id. Call `list_datasets` and use an id it returns.
- `invalid_filter`: a filter key or enum value the dataset does not accept, often a `kind` from another dataset. Call `describe_dataset` and fix the filter.

## 5. Grounding rules

- Never invent rows, directories, prices, or link types. Report only what the tools returned. If a query returns no rows, say so.
- Distinguish returned facts from your recommendations. Label or structure them so the user can tell what came from the dataset versus your advice.
- Never claim a submission happened just because a directory was found.
- Cite `last_verified` for every directory you recommend, such as "verified 2026-12-21".
- Prefer rows with `status: "live"`. Mention `paused` or `dead` rows only when the user asks, and label them.
- Show `submit_url` so the user can submit, and `requirements` when it is not null.
- When `link_rel` is `unknown`, say the link type is unknown; do not guess.
- When `requires_backlink` is `true`, tell the user the listing asks for a link back to the directory.
- Describe `price_usd` as the cheapest paid option, not the only price.
