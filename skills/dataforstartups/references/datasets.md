<!-- Generated from contract/datasets.json by scripts/generate-datasets.mjs. Do not edit. -->

# DataForStartups dataset reference

Every field, filter, allowed value and sort. If a call returns `invalid_filter`, trust `describe_dataset` over this file.

- All filters in a call must match. Each filter takes one value.
- `min_*` and `from_date` include the value you give. `verified_after` does not: it means later than that day.
- A filter of type `string` matches the whole value, not a part of it. In a comma-separated field it matches one whole item. Copy the spelling from a row you already have.
- `null` means there is no value or it is not known. Never read it as zero, free or any.
- `paid` datasets give the Free plan 25 rows.

## Directories (`directory`)

- Datasets: `startup-directories`, `mcp-directories`, `design-directories`, `mac-app-directories`
- Access: `free`
- Sorts: `name`, `last_verified`, `domain_rating`, `monthly_visits`. The first one is the default.

### Filters

| Filter | Type | Allowed values |
| --- | --- | --- |
| `kind` | one value | see below |
| `cost` | one value | `free`, `paid`, `free_and_paid`, `unknown` |
| `link_rel` | one value | `dofollow`, `nofollow`, `ugc`, `sponsored`, `none`, `mixed`, `conditional`, `unknown` |
| `submit_via` | one value | `form`, `pull_request`, `issue`, `cli`, `email`, `launch`, `application`, `account`, `unknown` |
| `requires_backlink` | boolean |  |
| `status` | one value | `live`, `paused`, `dead` |
| `category` | one value | `AI tool directory`, `SaaS directory`, `general web directory`, `launch platform`, `review site`, `community`, `startup database`, `MCP directory`, `agent/plugin marketplace`, `app/integration marketplace`, `API-dev directory`, `newsletter` |
| `min_domain_rating` | number |  |
| `min_monthly_visits` | number |  |
| `verified_after` | date, `YYYY-MM-DD` |  |

`kind` values per dataset:

- `startup-directories`: `launch_platform`, `directory`, `review_site`, `community`, `newsletter`, `press`, `marketplace`
- `mcp-directories`: `registry`, `directory`, `github_list`, `ai_app`
- `design-directories`: `tool_directory`, `plugin_marketplace`, `site_gallery`, `link_roundup`, `launch_platform`
- `mac-app-directories`: `software_catalog`, `alternatives`, `github_list`, `menu_bar`, `launch_platform`, `marketplace`

### Fields

| Field | Type | Meaning |
| --- | --- | --- |
| `id` | string | Slug of the directory. Stable across updates. |
| `name` | string | Name of the directory. |
| `url` | string | Homepage of the directory. |
| `submit_url` | string or null | Page where you submit a listing. |
| `dataset` | string | Dataset id the row belongs to. |
| `kind` | one value | Type of directory. |
| `submit_via` | one value | How you submit a listing. |
| `cost` | one value | What a listing costs. |
| `price_usd` | number or null | Price in US dollars of the cheapest paid option. Null when there is none or it is not known. |
| `link_rel` | one value | The rel of the link a listing gets. |
| `requires_account` | boolean or null | Whether you need an account on the directory to submit. Null when not known. |
| `requires_backlink` | boolean or null | Whether the free listing asks you to link back to the directory from your site. Null when not known. |
| `requirements` | string or null | Conditions a product must meet to be listed, such as open-source apps only. |
| `status` | one value | Whether the directory takes submissions. |
| `last_verified` | date, `YYYY-MM-DD` | Day the submit page was last checked, as an ISO date. |
| `notes` | string or null | Anything else worth knowing before you submit. |
| `domain_rating` | number or null | Ahrefs Domain Rating (0-100) when available. |
| `monthly_visits` | number or null | Estimated monthly visits when available. |
| `category` | string or null | What the directory lists, in finer groups than kind, when available. |
| `cost_text` | string or null | What a listing costs, with every price, such as freemium ($29, $49). |
| `previous_month_visits` | number or null | Visits in the month before traffic_month. |
| `two_months_ago_visits` | number or null | Visits two months before traffic_month. |
| `traffic_month` | string or null | Month monthly_visits was measured in, as YYYY-MM. |
| `traffic_trend_pct` | number or null | Change in visits over the three months, in percent. |
| `ai_traffic_pct` | number or null | Share of visits that come from AI search, in percent. |
| `top_country` | string or null | Country with the most visits, as an ISO code. |
| `global_rank` | number or null | Similarweb global rank. |
| `metrics_for` | string or null | Whether the visits and Domain Rating are of the directory itself or of the platform it is a page of. Values: `this site`, `parent platform`. |

## Credits and perks (`perk`)

- Datasets: `startup-credits`, `oss-perks`
- Access: `free`
- Sorts: `value_usd`, `provider`, `last_verified`. The first one is the default.

### Filters

| Filter | Type | Allowed values |
| --- | --- | --- |
| `category` | one value | see below |
| `perk_type` | one value | `credits`, `free_plan`, `discount`, `fee_waiver`, `grant`, `other` |
| `requires_partner` | boolean |  |
| `min_value_usd` | number |  |
| `provider` | string |  |
| `verified_after` | date, `YYYY-MM-DD` |  |

`category` values per dataset:

- `startup-credits`: `ai`, `analytics`, `cloud`, `data`, `design`, `devtools`, `finance`, `legal-hr`, `perk-bundles`, `productivity`, `sales-marketing`
- `oss-perks`: `ai`, `analytics`, `ci-cd`, `communication`, `credentials`, `devtools`, `funding`, `hosting`, `infrastructure`, `monitoring`, `security`, `support`, `testing`

### Fields

| Field | Type | Meaning |
| --- | --- | --- |
| `id` | string | Slug of the program. Stable across updates. |
| `dataset` | string | Dataset id the row belongs to. |
| `provider` | string | Company or organization offering the perk or credit. |
| `program` | string | Official name of the credit or perk program. |
| `url` | string | Program landing page URL. |
| `apply_url` | string or null | Direct application URL when separate from the homepage. |
| `category` | one value | Product or infrastructure category. |
| `perk_type` | one value | Type of benefit offered. |
| `value_usd` | number or null | Maximum stated dollar value in USD when quantified; null otherwise. |
| `value_text` | string | Human-readable summary of the credits or perk value. |
| `description` | string or null | Detailed summary of what the program includes. |
| `requires_partner` | boolean | Whether claiming requires an investor, accelerator, or partner organization. |
| `eligibility` | string or null | Qualification criteria for applicants. |
| `requirements` | string or null | Ongoing conditions such as attribution badges or license terms. |
| `duration` | string or null | How long the credits or free plan remain valid. |
| `tags` | string or null | Comma-separated topic tags when available. |
| `last_verified` | date, `YYYY-MM-DD` | ISO date the program was last verified. |

## X launches (`x_launch`)

- Datasets: `x-launches`
- Access: `free`
- Sorts: `likes`, `views`, `posted_on`, `bookmarks`, `vs_usual`. The first one is the default.

### Filters

| Filter | Type | Allowed values |
| --- | --- | --- |
| `category` | string |  |
| `launch_type` | one value | `new_product`, `feature`, `open_source`, `model` |
| `posted_by` | one value | `company`, `founder`, `other` |
| `handle` | string |  |
| `company` | string |  |
| `hook_type` | string |  |
| `video_style` | string |  |
| `has_video` | boolean |  |
| `shows_product` | boolean |  |
| `from_date` | date, `YYYY-MM-DD` |  |
| `min_likes` | number |  |
| `min_views` | number |  |
| `verified_after` | date, `YYYY-MM-DD` |  |

### Fields

| Field | Type | Meaning |
| --- | --- | --- |
| `id` | string | X status id of the launch post. |
| `product` | string or null | Product name announced in the launch. |
| `company` | string or null | Company or team behind the launch. |
| `handle` | string | X handle that posted the launch. |
| `post_url` | string | Direct URL to the X post. |
| `text` | string | Full text of the launch post. |
| `first_line` | string or null | Opening hook line of the post. |
| `category` | string | Product category (for example, AI agents). |
| `launch_type` | one value | Kind of launch announcement. |
| `hook_type` | string or null | Classified opening hook pattern. |
| `posted_by` | one value | Whether posted by company, founder, or other account. |
| `posted_on` | date, `YYYY-MM-DD` | ISO date the launch was posted on X. |
| `language` | string or null | ISO language code of the speech in the launch video. |
| `likes` | number | Like count on the post. |
| `views` | number | View count on the post. |
| `bookmarks` | number | Bookmark count on the post. |
| `replies` | number | Reply count on the post. |
| `reposts` | number | Repost count on the post. |
| `quotes` | number | Quote post count. |
| `followers` | number or null | Follower count of the posting account. |
| `vs_usual` | number or null | Engagement multiplier relative to the account's usual posts. |
| `has_video` | boolean | Whether the launch post includes a video. |
| `media_type` | string or null | Primary media format attached to the post. |
| `video_url` | string or null | Direct video asset URL when available. |
| `video_seconds` | number or null | Duration of the launch video in seconds. |
| `video_style` | string or null | Production style of the video (for example, demo, mixed, motion). |
| `video_shows` | string or null | Summary of what the launch video shows. |
| `has_speech` | boolean or null | Whether the video contains spoken narration. |
| `shows_product` | boolean or null | Whether the video shows the actual product UI. |
| `transcript` | string or null | What is said in the launch video. |
| `on_screen_text` | string or null | Notable on-screen text shown in the video. |
| `likely_paid_views` | boolean or null | Heuristic flag for likely promoted views. |
| `last_verified` | date, `YYYY-MM-DD` | ISO date the row was last verified. |

## Ambassador programs (`ambassador`)

- Datasets: `ambassador-programs`
- Access: `free`
- Sorts: `company`, `last_verified`. The first one is the default.

### Filters

| Filter | Type | Allowed values |
| --- | --- | --- |
| `program_type` | one value | `ambassador`, `champion`, `fellows`, `creator`, `student` |
| `status` | one value | `open`, `waitlist`, `invite_only`, `coming_soon`, `closed` |
| `benefits` | one value | `cash`, `credits`, `free_plan`, `event_funding`, `travel`, `swag`, `early_access`, `team_access`, `recognition` |
| `company` | string |  |
| `verified_after` | date, `YYYY-MM-DD` |  |

### Fields

| Field | Type | Meaning |
| --- | --- | --- |
| `id` | string | Slug of the program. Stable across updates. |
| `dataset` | string | Dataset id the row belongs to. |
| `company` | string | Company or organization that runs the program. |
| `product` | string | Product you would represent. |
| `program` | string | Official name of the program. |
| `program_type` | one value | Kind of program. |
| `url` | string | Official program page. |
| `apply_url` | string or null | Application form when separate from the program page. |
| `status` | one value | Whether the program takes applications. |
| `description` | string | What ambassadors do and what stands out about the program. |
| `benefits` | string or null | Comma-separated benefits. Filter by one value to match every program that has it. Null when none are published. |
| `commitment` | string or null | Time or output the program asks for, when published. |
| `eligibility` | string or null | Who can apply, when published. |
| `last_verified` | date, `YYYY-MM-DD` | ISO date the program was last checked. |

## Founder posts (`post`)

- Datasets: `founder-posts`
- Access: `paid`
- Sorts: `vs_usual`, `likes`, `views`, `posted_on`. The first one is the default.

### Filters

| Filter | Type | Allowed values |
| --- | --- | --- |
| `platform` | one value | `x`, `linkedin` |
| `hook_type` | one value | `announcement`, `bold_claim`, `story`, `number_result`, `how_to`, `contrarian`, `question`, `joke`, `problem` |
| `format` | one value | `text`, `image`, `video`, `carousel`, `link` |
| `topic` | one value | `product`, `ai_tools`, `growth_marketing`, `founder_life`, `industry_opinion`, `business_strategy`, `building_engineering`, `hiring_team`, `fundraising` |
| `goal` | one value | `launch`, `authority`, `reach`, `social_proof`, `leads`, `community`, `hiring` |
| `audience_size` | one value | `under_10k`, `10k_to_100k`, `over_100k` |
| `handle` | string |  |
| `min_vs_usual` | number |  |
| `min_likes` | number |  |
| `from_date` | date, `YYYY-MM-DD` |  |
| `verified_after` | date, `YYYY-MM-DD` |  |

### Fields

| Field | Type | Meaning |
| --- | --- | --- |
| `id` | string | Platform and post id. Stable across updates. |
| `dataset` | string | Dataset id the row belongs to. |
| `platform` | one value | Where it was posted. |
| `author` | string | Founder who posted it. |
| `handle` | string | Handle of the founder on the platform. |
| `author_url` | string | Profile URL. |
| `followers` | number or null | Followers of the founder. Null on LinkedIn. |
| `audience_size` | string or null | Followers in three groups. Null on LinkedIn. |
| `post_url` | string | The original post. |
| `posted_on` | date, `YYYY-MM-DD` | ISO date of the post. |
| `hook` | string | First line of the post. |
| `excerpt` | string | Start of the post, up to 280 characters. |
| `hook_type` | one value | How the first line opens. |
| `format` | one value | What the post carries besides text. |
| `topic` | one value | What the post is mainly about. |
| `goal` | one value | What the post mainly does for its author. |
| `likes` | number | Likes, or reactions. |
| `comments` | number | Replies or comments. |
| `reposts` | number | Reposts, with quotes on X. |
| `bookmarks` | number or null | Bookmarks. Null on LinkedIn. |
| `views` | number or null | Views. Null on LinkedIn, which does not publish them. |
| `vs_usual` | number | How many times the founder's median recent post this one reached, by views on X and by reactions on LinkedIn. |
| `why_it_worked` | string | What in the writing or format likely helped. An AI model wrote it from the post and its numbers. |
| `last_verified` | date, `YYYY-MM-DD` | ISO date the numbers were read. |

## UGC posts (`ugc`)

- Datasets: `ugc-posts`
- Access: `paid`
- Sorts: `views`, `likes`, `posted_on`, `saves`, `shares`. The first one is the default.

### Filters

| Filter | Type | Allowed values |
| --- | --- | --- |
| `platform` | one value | `TikTok`, `Instagram` |
| `brand` | string |  |
| `industry` | string |  |
| `style` | string |  |
| `hook_type` | string |  |
| `language` | string |  |
| `has_transcript` | boolean |  |
| `has_on_screen_text` | boolean |  |
| `min_views` | number |  |
| `min_likes` | number |  |
| `from_date` | date, `YYYY-MM-DD` |  |

### Fields

| Field | Type | Meaning |
| --- | --- | --- |
| `id` | string | Opaque post ID. |
| `platform` | one value | Social platform. |
| `brand` | string | Featured brand. |
| `industry` | string | Brand industry. |
| `style` | string | Creative format, such as Talking head or Photo carousel. |
| `hook_type` | string | Opening hook pattern. |
| `posted_on` | date, `YYYY-MM-DD` | Publication date (YYYY-MM-DD). |
| `language` | string or null | Language code when known. |
| `duration_sec` | number or null | Video duration in seconds. |
| `views` | number or null | View count when available. |
| `likes` | number | Like count. |
| `comments` | number or null | Comment count. |
| `saves` | number or null | Save count. |
| `shares` | number or null | Share count. |
| `opening_line` | string or null | Opening line of the post. |
| `summary` | string or null | Short description of the creative. |
| `caption` | string or null | Caption accompanying the post. |
| `transcript` | string or null | Spoken words as plain text. |
| `on_screen_text` | string or null | Text detected in sampled frames of videos without speech transcripts. |
| `slide_text` | string or null | Carousel slide text in order, separated by newlines. |
| `has_transcript` | boolean | Whether a transcript is available. |
| `has_on_screen_text` | boolean | Whether sampled video text is available. |

## Angel investors (`angel`)

- Datasets: `angel-investors`
- Access: `free`
- Sorts: `name`, `check_max_usd`. The first one is the default.

### Filters

| Filter | Type | Allowed values |
| --- | --- | --- |
| `sectors` | one value | `ai`, `web3`, `fintech`, `climate`, `health`, `biotech`, `devtools`, `b2b-saas`, `consumer`, `deeptech`, `hardware`, `robotics`, `open-source`, `security`, `edtech`, `gaming`, `marketplace`, `social-impact`, `defense` |
| `stages` | one value | `idea`, `pre-seed`, `seed`, `series-a`, `growth` |
| `invests_in` | one value | `global`, `us`, `canada`, `latam`, `europe`, `uk`, `india`, `asia`, `mena`, `africa`, `oceania` |
| `based_in` | one value | `us`, `canada`, `latam`, `europe`, `uk`, `india`, `asia`, `mena`, `africa`, `oceania` |
| `pitch_route` | one value | `direct`, `network`, `research_only` |
| `network` | string |  |
| `portfolio` | string |  |
| `verified_after` | date, `YYYY-MM-DD` |  |

### Fields

| Field | Type | Meaning |
| --- | --- | --- |
| `id` | string | Slug of the investor's name. Stable across updates. |
| `dataset` | string | Dataset id the row belongs to. |
| `name` | string | Name of the investor. |
| `location` | string or null | City or country the investor is in, when published. |
| `countries` | string or null | Comma-separated countries the investor is based in. |
| `based_in` | string or null | Comma-separated regions the investor is based in. |
| `invests_in` | string or null | Comma-separated regions the investor backs startups in. Worldwide investors have global, not every region. Null when not known. |
| `sectors` | string or null | Comma-separated sectors. Filter by one value to match every investor that has it. Null when none are published. |
| `stages` | string or null | Comma-separated stages the investor backs. Null when none are published. |
| `check_size` | string or null | Typical check as published, in its own currency, such as $25K–$100K. |
| `check_max_usd` | number or null | Highest amount in check_size. Null when it is not published or not in US dollars. |
| `pitch_route` | one value | How to reach the investor: direct, through the network they belong to, or research_only when they have no known way to pitch. |
| `network` | string or null | Angel group or fund that takes the application. |
| `portfolio` | string or null | Comma-separated companies the investor backed. A selection, not all of them. |
| `last_verified` | date, `YYYY-MM-DD` | ISO date the row was last updated. |
