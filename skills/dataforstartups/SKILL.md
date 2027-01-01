---
name: dataforstartups
description: Set up and use DataForStartups, growth datasets for founders served over MCP. Use when the user says "Set up https://dataforstartups.io/skill.md", asks where to list or submit a Mac app, a design tool, an MCP server, or any startup (directories, registries, galleries, marketplaces, awesome lists, launch platforms, review sites, communities, press, backlinks), asks for startup credits or open-source perks, asks which angel investors to pitch or who invests in a sector or stage, asks which ambassador, champion, or fellows programs to join, asks what to post on X or LinkedIn or which launches, posts and hooks work for founders, studies TikTok and Instagram UGC hooks and transcripts, or asks to query or export a DataForStartups dataset.
license: MIT
metadata:
  author: dataforstartups
  version: "0.3.1"
---

# DataForStartups

DataForStartups serves datasets founders use to grow, through one MCP server:

- server name: `dataforstartups`
- URL: `https://api.dataforstartups.io/mcp`
- transport: streamable HTTP, authorization: OAuth in the browser
- datasets (all in preview):
  - `startup-directories`: where any startup can be submitted, with traffic, Domain Rating and prices (launch platforms, directories, review sites, communities, newsletters, tech press, marketplaces)
  - `mcp-directories`: where an MCP server can be listed (the official MCP Registry and other registries, MCP directories, awesome lists, AI apps with connector directories)
  - `design-directories`: where a design tool can be listed (tool directories, Figma and Framer plugin marketplaces, site galleries, link roundups, launch platforms)
  - `mac-app-directories`: where a Mac app can be listed (catalogs, alternatives sites, awesome lists, menu-bar app directories, launch platforms, marketplaces)
  - `startup-credits`: cloud, AI, devtools, and SaaS credit programs for startups with dollar values and partner requirements
  - `oss-perks`: free tools, hosting, CI/CD, AI coding plans, security scanners, and grants for open-source projects and maintainers
  - `x-launches`: startup and AI launch posts on X with engagement metrics, opening hook types, and launch video transcripts
  - `ambassador-programs`: ambassador, champion, fellow, creator, and student programs from startups and developer tool companies, with benefits, commitment, eligibility, and application status
  - `founder-posts`: posts by startup founders on X and LinkedIn that beat the author's usual reach, with the hook, format, topic, goal, and why each one worked
  - `ugc-posts`: TikTok and Instagram videos and photo carousels from brands, with hooks, transcripts, on-screen text, slide text, and engagement
  - `angel-investors`: angel investors with sectors, stages, regions, typical checks, past investments, and whether to pitch directly or through a network

The user signs in at https://app.dataforstartups.io. Every call needs that account, for free datasets too. The client gets its own token when the user signs in, so never ask for an API key. Docs: https://dataforstartups.io/docs

Plans (https://dataforstartups.io/pricing):

- **Free**: 300 rows a month from any dataset, but only 25 rows each of `founder-posts` and `ugc-posts`, and no `export_dataset`. Works without paying.
- **Founder and Lifetime**: 3,000 rows a month. **Team**: 10,000, shared. All of `founder-posts` and `ugc-posts`, with CSV and JSON exports.
- Every row sent counts, a repeated one too. Filter first, set a `limit` that fits the question, and keep rows you already have instead of asking again. New rows come on the first of the month, in UTC.

Checkout is run by Dodo Payments. It opens from the Billing page of the dashboard or from the `checkout_url` in an error.

## 1. Discovery workflow

Follow this when the user wants places to list a product, credits or perks, investors, programs, or examples of posts and launches. If the tools are not there yet, do section 2 first.

1. **Gather context.** If the user has not said, ask for the **product category** (startup or SaaS, Mac app, design tool, MCP server, open-source project) and the **audience** or eligibility (commercial or open source, accelerator-backed or bootstrapped, remote or local MCP server, stage and region for investors). Ask briefly about limits that change the filters: free only, dofollow links, how to submit, no backlink, no partner.
2. **Pick the dataset and check the filters.** Map the goal to one or more datasets. Use the filters in section 3, and call `describe_dataset` before using a key or value you are unsure of. It sends no rows, so it does not count.
3. **Query.** Call `query_dataset`, or `query_directories` for directories, with filters and a `limit` that fits the question. Prefer `status: "live"` for directories and `status: "open"` for programs. Page with `next_cursor` only when the user needs more.
4. **Keep facts apart from recommendations.** For each item, show:
   - **Returned facts**: values straight from the tool, such as the name, link, cost, requirements and `last_verified`.
   - **Recommendation**: why it fits this product and audience, and in which order to act.
5. **Never claim that something was submitted, applied for, or sent.** These tools only find places, programs and people. A returned row does not mean the product was submitted, listed, queued, or pitched. Hand the user the link (`submit_url`, `apply_url` or `url`) and how to use it, and offer to draft the text.

## 2. Connect and authorize

If a server named `dataforstartups` already exists, for example because this skill came with the Agent Plugin and its `mcp.json`, skip to **Authorize**.

### Add the MCP server

Identify the client you are running in. If you cannot tell, ask the user.

- **Claude Code**: run

  ```bash
  claude mcp add --transport http dataforstartups https://api.dataforstartups.io/mcp
  ```

- **Codex**: add this block to `~/.codex/config.toml`, keeping the rest of the file:

  ```toml
  [mcp_servers.dataforstartups]
  url = "https://api.dataforstartups.io/mcp"
  ```

- **Grok Build (formerly Cursor) and Kiro**: merge into `mcpServers` in `.cursor/mcp.json` or `.kiro/settings/mcp.json`. Do not overwrite other servers:

  ```json
  {
    "mcpServers": {
      "dataforstartups": {
        "url": "https://api.dataforstartups.io/mcp"
      }
    }
  }
  ```

- **VS Code and GitHub Copilot**: merge into `servers` in `.vscode/mcp.json`. Do not overwrite other servers:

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

- **Any other MCP client**: register a remote server named `dataforstartups` at `https://api.dataforstartups.io/mcp` with streamable HTTP transport. The client handles OAuth.

### Authorize

Tell the user, before the flow starts: "A browser window will open. Sign in at app.dataforstartups.io, then come back here."

- **Claude Code**: ask the user to run `/mcp`, select `dataforstartups`, and authenticate. If the server is not listed, ask them to restart Claude Code first.
- **Codex**: run `codex mcp login dataforstartups`. Ask the user to restart Codex if the server does not load.
- **Grok Build, Kiro, VS Code and GitHub Copilot**: ask the user to open the MCP settings, find `dataforstartups`, and log in.
- **Other clients**: the first tool call opens the browser.

Wait for the user to confirm they finished in the browser.

### Verify

Call `list_datasets`. Success returns the 11 datasets listed above. Report their ids and titles to the user, then start the discovery workflow. On an error, follow section 4.

## 3. Tools

- `list_datasets()` returns `[{ id, title, description, schema_family, access, fields, updated_at }]`. `access` is `free` or `paid`. `paid` datasets give the Free plan 25 rows.
- `describe_dataset({ dataset })` returns each field with its type, enum values, and description.
- `query_dataset({ dataset, filters?, sort?, limit?, cursor? })` returns `{ rows, next_cursor }` for any dataset.
  - `limit`: default 25, maximum 100. Pass `next_cursor` as `cursor` for the next page; `null` means the last page.
  - If fewer rows are left this month than you asked for, you get those with a `next_cursor`, and the next call returns `row_limit_reached`. Keep and use the rows you got.
  - On the Free plan, `founder-posts` and `ugc-posts` always give the same 25 rows, and filters only search those. `preview_limited: true` says so. If nothing matches, say that only the 25 preview rows were searched. A query for more than 25 returns `payment_required`.
- `query_directories({ dataset, filters?, sort?, limit?, cursor? })` is the same, for the four directory datasets only.
- `export_dataset({ dataset, format: "csv" | "json", filters? })` returns `{ url, expires_at }`. The link is valid for 15 minutes and 3 downloads. Give the user the link, or download the file right away if they asked for a file. Every row in the file counts. On Free it returns `payment_required`.

Use export when the user wants a file, a spreadsheet, or every row. Use a query for answers in the chat. On the Free plan, write the rows you have to the file yourself, and tell the user that exports and the other posts need a paid plan.

### Filters and sorts

All filters must match, and each takes one value. Dates are ISO dates such as `2026-12-21`. When this skill is installed with its `references/` folder, [`references/datasets.md`](./references/datasets.md) has every field and allowed value. Without it, call `describe_dataset` or see https://dataforstartups.io/docs/apis.

**Directories** (`startup-directories`, `mcp-directories`, `design-directories`, `mac-app-directories`)

- Filters: `kind`, `cost`, `link_rel`, `submit_via`, `requires_backlink` (boolean), `status`, `category`, `min_domain_rating`, `min_monthly_visits`, `verified_after`.
- Sorts: `name`, `last_verified`, `domain_rating`, `monthly_visits`. For "which are worth it", sort by `monthly_visits`.
- `kind` per dataset:
  - `startup-directories`: `launch_platform`, `directory`, `review_site`, `community`, `newsletter`, `press`, `marketplace`
  - `mcp-directories`: `registry`, `directory`, `github_list`, `ai_app`
  - `design-directories`: `tool_directory`, `plugin_marketplace`, `site_gallery`, `link_roundup`, `launch_platform`
  - `mac-app-directories`: `software_catalog`, `alternatives`, `github_list`, `menu_bar`, `launch_platform`, `marketplace`
- `submit_via`: `form`, `pull_request`, `issue` (open a GitHub issue), `cli` (publish with a command, such as `mcp-publisher publish`), `email`, `launch`, `application`, `account`, `unknown`.
- Order for `mcp-directories`: registry first. Query `kind: "registry"` and start with the Official MCP Registry (`submit_via: "cli"`), then the other registries, then `directory`, `github_list`, and `ai_app` rows. Check `requirements` against the user's server type (remote or local) before recommending a row.
- When `metrics_for` is `parent platform`, the visits and Domain Rating are those of the larger site: say so.

| User says                             | Filter                                                |
| ------------------------------------- | ----------------------------------------------------- |
| free                                  | `cost: "free"`                                        |
| dofollow links, backlinks that count  | `link_rel: "dofollow"`                                |
| through a form                        | `submit_via: "form"`                                  |
| through a pull request, awesome lists | `submit_via: "pull_request"` or `kind: "github_list"` |
| no backlink, no badge on my site      | `requires_backlink: false`                            |
| still active, open for submissions    | `status: "live"`                                      |
| checked recently, since a date        | `verified_after: "<ISO date>"`                        |

**Credits and perks** (`startup-credits`, `oss-perks`)

- Filters: `category` (differs per dataset), `perk_type` (`credits`, `free_plan`, `discount`, `fee_waiver`, `grant`, `other`), `requires_partner` (boolean), `min_value_usd`, `provider`, `verified_after`.
- Sorts: `value_usd`, `provider`, `last_verified`.
- Sort by `value_usd` for the biggest credits. Filter `requires_partner: false` when the user has no accelerator or investor.

**X launches** (`x-launches`)

- Filters: `category`, `launch_type` (`new_product`, `feature`, `open_source`, `model`), `posted_by` (`company`, `founder`, `other`), `handle`, `company`, `hook_type`, `video_style`, `has_video`, `shows_product`, `from_date`, `min_likes`, `min_views`, `verified_after`.
- Sorts: `likes`, `views`, `posted_on`, `bookmarks`, `vs_usual`.

**Ambassador programs** (`ambassador-programs`)

- Filters: `program_type` (`ambassador`, `champion`, `fellows`, `creator`, `student`), `status` (`open`, `waitlist`, `invite_only`, `coming_soon`, `closed`), `benefits` (one of `cash`, `credits`, `free_plan`, `event_funding`, `travel`, `swag`, `early_access`, `team_access`, `recognition`), `company`, `verified_after`.
- Sorts: `company`, `last_verified`.
- Filter `status: "open"` unless the user asks for other programs.

**Founder posts** (`founder-posts`)

- Filters: `platform` (`x`, `linkedin`), `hook_type`, `format`, `topic`, `goal`, `audience_size` (`under_10k`, `10k_to_100k`, `over_100k`), `handle`, `min_vs_usual`, `min_likes`, `from_date`, `verified_after`.
- Sorts: `vs_usual`, `likes`, `views`, `posted_on`.
- When the user asks for help with a post, find rows with the same goal and a similar audience, show `post_url`, then write something new in the user's own words. Never copy a post.

**UGC posts** (`ugc-posts`)

- Filters: `platform` (`TikTok`, `Instagram`), `brand`, `industry`, `style`, `hook_type`, `language`, `has_transcript`, `has_on_screen_text`, `min_views`, `min_likes`, `from_date`.
- Sorts: `views`, `likes`, `posted_on`, `saves`, `shares`.
- Compare `opening_line` with `transcript` for spoken hooks; use `slide_text` for carousels. `on_screen_text` only covers videos without speech, so never require both text flags.
- Engagement is a snapshot, not live. `null` means unavailable, not zero.

**Angel investors** (`angel-investors`)

- Filters: `sectors` (`ai`, `fintech`, `devtools`, `b2b-saas` and more), `stages` (`idea`, `pre-seed`, `seed`, `series-a`, `growth`), `invests_in` and `based_in` (`us`, `canada`, `latam`, `europe`, `uk`, `india`, `asia`, `mena`, `africa`, `oceania`; `invests_in` also `global`), `pitch_route` (`direct`, `network`, `research_only`), `network`, `portfolio` (one company they backed), `verified_after`.
- Sorts: `name`, `check_max_usd`.
- For a region, query `invests_in` once with the region and once with `global`.
- Many rows have no sectors, stages or check. `null` means not published, so never present it as "any".
- Rows hold no contact details. Say so, name the `network` when `pitch_route` is `network`, and never guess an email address.

## 4. Errors

An error has a code in `error`, a `message`, and sometimes `checkout_url` and `resets_at`.

- `unauthorized`: no valid token. The client re-runs OAuth. Tell the user a browser window will open to sign in; in Claude Code ask them to run `/mcp` and authenticate `dataforstartups`; in Codex run `codex mcp login dataforstartups`. Retry after they confirm.
- `payment_required`: the account is on Free and asked for an export, or for more than 25 rows of `founder-posts` or `ugc-posts`. Show the `checkout_url` as a link, say the plans are at https://dataforstartups.io/pricing and checkout runs through Dodo Payments, and retry after the user confirms they upgraded. Never retry in a loop. If they stay on Free, keep working within 25 rows of those two datasets and 300 rows a month.
- `row_limit_reached`: the rows of this month are used, or an export is bigger than what is left. For an export, add filters; the file was not made and cost nothing. Otherwise tell the user when `resets_at` is and show the `checkout_url` if there is one. Never retry in a loop.
- `rate_limited`: more than 60 calls in a minute. Wait a minute, then go on.
- `insufficient_scope`: the token may read but not export. Ask the user to connect again and allow `datasets:export`.
- `not_found`: unknown dataset id. Call `list_datasets` and use an id it returns.
- `invalid_filter`: a filter key, value or sort the dataset does not accept, often a `kind` or `category` from another dataset. Call `describe_dataset` and fix it.

## 5. Rules

- Never invent rows, directories, perks, posts, investors, prices, or link types. Report only what the tools returned. If a query returns no rows, say so.
- Label what came from the dataset and what is your advice.
- Never say a submission, application, or pitch happened because a row was found.
- Cite `last_verified` for everything you recommend that has it, such as "verified 2026-12-21".
- Prefer directories with `status: "live"`. Mention `paused` or `dead` rows only when the user asks, and label them.
- Show `submit_url` (`apply_url` or `url` for perks and programs) so the user can act, and `requirements` and `eligibility` when they are not null.
- When `link_rel` is `unknown`, say the link type is unknown; do not guess.
- When `requires_backlink` is `true`, tell the user the listing asks for a link back to the directory.
- Describe `price_usd` as the cheapest paid option, not the only price.
