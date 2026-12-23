# DataForStartups Dataset Reference

Always prefer `describe_dataset({ dataset })` when unsure of a filter key or enum value.

## Directory schema (`directory`)

Datasets: `startup-directories`, `mcp-directories`, `design-directories`, `mac-app-directories`.

- **Row fields (18)**: `id`, `name`, `url`, `submit_url`, `dataset`, `kind`, `submit_via`, `cost`, `price_usd`, `link_rel`, `requires_account`, `requires_backlink`, `requirements`, `status`, `last_verified`, `notes`, `domain_rating`, `monthly_visits`.
- **Sort fields**: `name`, `last_verified`, `domain_rating`, `monthly_visits`.
- **Filter keys**: `kind`, `cost`, `link_rel`, `submit_via`, `requires_backlink` (boolean), `status`, `verified_after` (ISO date).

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

### Allowed `kind` values per dataset

- `startup-directories`: `launch_platform`, `directory`, `review_site`, `community`, `newsletter`, `press`, `marketplace`
- `mcp-directories`: `registry`, `directory`, `github_list`, `ai_app`
- `design-directories`: `tool_directory`, `plugin_marketplace`, `site_gallery`, `link_roundup`, `launch_platform`
- `mac-app-directories`: `software_catalog`, `alternatives`, `github_list`, `menu_bar`, `launch_platform`, `marketplace`

`submit_via` values: `form`, `pull_request`, `issue`, `cli`, `email`, `launch`, `application`, `account`.

## Perk schema (`perk`)

Datasets: `startup-credits`, `oss-perks`.

- **Row fields (18)**: `id`, `dataset`, `provider`, `program`, `url`, `apply_url`, `category`, `perk_type`, `value_usd`, `value_text`, `description`, `requires_partner`, `eligibility`, `requirements`, `duration`, `tags`, `source`, `last_verified`.
- **Sort fields**: `value_usd`, `provider`, `last_verified`.
- **`perk_type` values**: `credits`, `free_plan`, `discount`, `fee_waiver`, `grant`, `other`.
- **Common filters**: `category`, `perk_type`, `requires_partner` (boolean). Call `describe_dataset` for each dataset's valid `category` values.

## X launch schema (`x_launch`)

Dataset: `x-launches`.

- **Sort fields**: `likes`, `views`, `posted_on`, `bookmarks`, `vs_usual`.
- Call `describe_dataset({ dataset: "x-launches" })` for the full list of 32 fields, hook types, and filter enums.
