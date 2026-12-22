# AuditHelm Contract (recorded 2026-12-04)

Specs 05–15 cite this file for AuditHelm tool facts. Paths are relative to `/home/wushi/Projects/`: `pal-growth/...` is this repo — the AuditHelm bridge moved here from palsync `7804a61`; `Audithelm-V1/...` is `PalBuilder/Audithelm-V1` (the AuditHelm pal, `main` at `95470b9`).

**Gate:** both keyword tools are committed (now in pal-growth, moved from palsync `7804a61`). `audithelm_keyword_metrics` came in palsync `0f31bf2`, `audithelm_keyword_ideas` in palsync `caa6374`, and the `getKeywordIdeas` action in Audithelm-V1 `95470b9`.

**Live calls:** skipped (tool not exposed in session). This session had no `audithelm_*` MCP tools. Output shapes below come from source and the pal-growth test fixtures (moved from palsync).

## Shared rules (all AuditHelm MCP tools)

- Tools are registered only when the AuditHelm config is complete. The server adds them mid-session with `tools/list_changed` (`pal-growth/src/mcp/audithelmTools.js:130`, `pal-growth/src/mcp/server.js:54`).
- `clientId` is an optional positive integer. When omitted, pal-growth uses the workspace link in `.palsync/audithelm.json`, else `invalid_input` naming `pal-growth audithelm link` (`pal-growth/src/mcp/audithelmTools.js:11`, `pal-growth/src/core/audithelm.js:118`).
- Success returns the API JSON plus a `message` field holding the JSON text (`pal-growth/src/mcp/audithelmTools.js:15`). Failure returns `{ok:false,error,message,action}` (`pal-growth/src/mcp/audithelmTools.js:19`).
- Transport errors: `not_configured`, `auth_failed` (HTTP 401/403), `bad_response`, `network_error` (`pal-growth/src/core/audithelm.js:124`, `pal-growth/src/core/audithelm.js:144`, `pal-growth/src/core/audithelm.js:154`). Default timeout 30 s (`pal-growth/src/core/audithelm.js:10`). pal-growth adds a fixed hint per server error code (`pal-growth/src/core/audithelm.js:22`).

## audithelm_keyword_metrics

- **MCP name:** `audithelm_keyword_metrics` (`pal-growth/src/mcp/audithelmTools.js:72`). **CLI:** `pal-growth audithelm keyword-metrics [clientId] <keyword...> [--location ...] [--language ...] [--refresh] [--json]` (`pal-growth/src/cli/audithelmCommand.js:22`). **API action:** `getKeywordMetrics`, 90 s timeout (`pal-growth/src/core/audithelm.js:177`, `pal-growth/src/core/audithelm.js:261`; handler `Audithelm-V1/workflows/api.js:674`).
- **Inputs:**
  - `keywords` (required): array of 1–1000 strings, each 1–80 characters (`pal-growth/src/mcp/audithelmTools.js:72`). The server also rejects a keyword over 10 words with `bad_keyword` (`Audithelm-V1/workflows/libs/keywordMetrics.js:7`, `Audithelm-V1/workflows/libs/keywordMetrics.js:284`). Duplicates are dropped (`Audithelm-V1/workflows/libs/keywordMetrics.js:252`). More than 1000 gives `keyword_cap` (`Audithelm-V1/workflows/libs/keywordMetrics.js:255`).
  - `location` (optional): a state or city name, or a Google Ads location code. Examples: `"Utah"`, `"Provo,Utah,United States"` (a city needs its state) (`pal-growth/src/mcp/audithelmTools.js:73`). A name is title-cased and gets the country suffix; digits are a location code (`Audithelm-V1/workflows/libs/keywordMetrics.js:293`). Default: the state in the client's `mapsLocation`, else the client's country (`Audithelm-V1/workflows/libs/keywordMetrics.js:304`). An unknown name gives `bad_location` "location not found: X" (`Audithelm-V1/workflows/libs/keywordMetrics.js:656`).
  - Countries: US, CA, GB, AU only; unknown `searchLocationCode` falls back to `2840` (United States) (`Audithelm-V1/workflows/libs/keywordMetrics.js:11`, `Audithelm-V1/workflows/libs/keywordMetrics.js:541`).
  - `language` (optional): default `en` (`Audithelm-V1/workflows/libs/keywordMetrics.js:10`).
  - `refresh` (optional bool): skips the cache and makes a paid call (`Audithelm-V1/workflows/libs/keywordMetrics.js:38`).
  - `clientId` (optional): see Shared rules.
- **Output:** top level `cost`, `location`, `locationCode`, `difficultyLocation`, `language`, `rows` (`Audithelm-V1/workflows/api.js:674`). Each row: `keyword`, `searchVolume`, `monthlySearches`, `cpc`, `competition`, `keywordDifficulty`, `difficultyError`, `location`, `locationCode`, `difficultyLocation`, `fetchedAt`, `fromCache` (`Audithelm-V1/workflows/libs/keywordMetrics.js:962`, fixture `pal-growth/test/audithelm.test.js:400`).
- **Semantics:**
  - `searchVolume: null` means no data or low data. It is never 0; empty or invalid values become `null` (`Audithelm-V1/workflows/libs/keywordMetrics.js:895`).
  - Volume uses the state/city `location`. `keywordDifficulty` is country-level only; `difficultyLocation` is the country name (`Audithelm-V1/workflows/libs/keywordMetrics.js:64`, `Audithelm-V1/workflows/libs/keywordMetrics.js:141`).
  - Cache TTL 30 days, keyed by client, keyword, location code, and language (`Audithelm-V1/workflows/libs/keywordMetrics.js:9`, `Audithelm-V1/workflows/libs/keywordMetrics.js:319`). A cache hit has `fromCache: true` and costs 0.
  - Spend caps: see `## Playbook data (spec 4: AI panel, generative AI data, CSV imports, added 2026-12-10)

Audithelm-V1 commits: `c1fd297`, `33139b1`, `3d6b282`, `a85123d`, `23f7a34`, `99bd534`. Live on the development pal only until the Owner deploys AuditHelm. The panel run step has offline proof only; no live panel run has happened yet.

- **`setAiPanel`** (new; MCP `audithelm_ai_panel_set`). Inputs: `clientId`, `prompts[]` (1..20 strings, each 1..300 characters after trim, no repeat ignoring case). Output: `clientId`, `panelVersion`, `prompts[{promptId, text}]`, `changed`. The same list keeps the version (`changed:false`); any other list adds a new version (first is 1) and keeps the old rows. Errors: `bad_request` (with a `message`), `not_found`.
- **`getAiPanel`** (new; MCP `audithelm_ai_panel`). Input: `clientId`. Output: `clientId`, `panelVersion`, `prompts[]`; `panelVersion:0` and `prompts:[]` when none exists.
- **Panel run.** The monthly AI run adds a `panel` step for a client with a panel: for each prompt, in order, ChatGPT, Perplexity, Gemini (live LLM responses; the model comes from each engine's `models` list and is stored in the run). It replaces the old per-keyword ChatGPT step for that client. Spend target $2 per client per month inside the workspace cap. A budget or cap stop leaves earlier prompts complete and records the skipped call count. A panel changed during a month applies from the next month's run.
- **`getAiVisibility`** (changed). Optional `panelVersion`. When the run has a panel, `run.panel` is `{panelVersion, engines[{engine, engineState}], results[], skipped}`; `engineState` is `ok`, `failed`, `capped` or `unsupported`. Each result: `promptId`, `engine`, `state`, `brandNamed`, `brandCited` (both `null` unless `state` is `ok`), `citedUrls[]`, `descriptionText` (500 characters), `competitorsNamed[]`, `runAt`. A client with no panel gets no `panel` key. All baseline keys stay.
- **`getSearchConsoleRows`** (changed). New input `scope`: `search` (default) or `generativeAi` (Google generative AI data, clicks, impressions, CTR, no position, from 2026-05-18). Other value is `bad_request`.
- **`importReport`** (new; MCP `audithelm_import_report`). Inputs: `clientId`, `kind` (`bing_ai_performance` or `gsc_links`), `start`, `end` (`yyyy-MM-dd`, both or none; none means today), `csv` (export text with a header row). Output: `clientId`, `kind`, `period`, `rowCount`, `stored`, `truncated`, `importedAt`. Limits: 1,000 stored rows, 20 columns, 500 characters per cell. The same client, kind and period replaces the earlier import. Errors: `bad_request` (header does not fit the kind, quote never closes, bad dates), `not_found`. The CSV text is never written to the activity log.
- **`getImportedReport`** (new; MCP `audithelm_imported_report`). Inputs: `clientId`, `kind`, optional `start`/`end`, `offset`, `limit` (default 100, max 1000). Output: `kind`, `period`, `columns[]`, `rows[]` (one object per row, keyed by header), `rowCount`, `total`, `truncated`, `importedAt`; `period:null` and no rows when nothing is stored.
- Open: the Google Links and Bing AI Performance header names are checked only against documentation until the Owner supplies real exports (GOAL blocker I-3).

## Limits and costs`.

## audithelm_keyword_ideas

- **MCP name:** `audithelm_keyword_ideas` (`pal-growth/src/mcp/audithelmTools.js:82`). **CLI:** `pal-growth audithelm keyword-ideas [clientId] --mode <...> [seed...] [--domain <host>] [--competitor <host>] [--location ...] [--language ...] [--limit <n>] [--min-volume <n>] [--refresh] [--json]` (`pal-growth/src/cli/audithelmCommand.js:23`). **API action:** `getKeywordIdeas`, 120 s timeout in pal-growth (`pal-growth/src/core/audithelm.js:313`; handler `Audithelm-V1/workflows/api.js:699`).
- **Inputs** (`pal-growth/src/mcp/audithelmTools.js:85`):
  - `mode` (required): `seeds` | `site` | `competitor_ranked` | `gap` (`Audithelm-V1/workflows/libs/keywordIdeas.js:231`). Another value gives `bad_mode` (`Audithelm-V1/workflows/libs/keywordIdeas.js:35`).
  - `seeds`: 1–20 strings, each 1–80 characters and at most 10 words. More than 20 gives `seed_cap`; the count is taken before duplicates are dropped (`Audithelm-V1/workflows/libs/keywordIdeas.js:5`, `Audithelm-V1/workflows/libs/keywordIdeas.js:260`).
  - `domain`: the site for `site` mode (default: the client's domain) and the ranked domain for `competitor_ranked` (required there) (`Audithelm-V1/workflows/libs/keywordIdeas.js:68`).
  - `competitorDomain`: required for `gap` (`Audithelm-V1/workflows/libs/keywordIdeas.js:74`).
  - `location`, `language`, `refresh`, `clientId`: as in `audithelm_keyword_metrics`.
  - `limit`: integer 1–1000, default 200 (`Audithelm-V1/workflows/libs/keywordIdeas.js:6`, `Audithelm-V1/workflows/libs/keywordIdeas.js:235`).
  - `minVolume`: number ≥ 0. It filters the returned rows only, not the paid call (`Audithelm-V1/workflows/libs/keywordIdeas.js:40`, `Audithelm-V1/workflows/libs/keywordIdeas.js:864`).
- **Modes and providers:**

  | `mode` | Provider endpoint | Location | `keywordDifficulty` | Rank fields |
  |---|---|---|---|---|
  | `seeds` | Google Ads `keywords_for_keywords` | state/city | `null` | none |
  | `site` | Google Ads `keywords_for_site` | state/city | `null` | none |
  | `competitor_ranked` | Labs `ranked_keywords` | country | yes | `rankPosition`, `rankUrl` |
  | `gap` | Labs `domain_intersection` (`intersections:false`) | country | yes | `rankPosition`, `rankUrl` (competitor) |

  Sources: `Audithelm-V1/workflows/libs/keywordIdeas.js:12` (endpoints), `Audithelm-V1/workflows/libs/keywordIdeas.js:105` (Ads location), `Audithelm-V1/workflows/libs/keywordIdeas.js:113` (Labs country), `Audithelm-V1/workflows/libs/keywordIdeas.js:472` (Ads rows set difficulty `null`), `Audithelm-V1/workflows/libs/keywordIdeas.js:550` (Labs rows), `Audithelm-V1/workflows/libs/keywordIdeas.js:500` (gap body). Labs modes ignore a state/city `location` with no error.
- **Output:** top level `cost`, `mode`, `location`, `locationCode`, `language`, `truncated`, `rows` (fixture `pal-growth/test/audithelm.test.js:503`). Each row: `keyword`, `searchVolume`, `monthlySearches`, `cpc`, `competition`, `keywordDifficulty`, `location`, `locationCode`, `fetchedAt`, `fromCache`, `source` (= mode), `seedKeyword`, `domain`, `rankPosition`, `rankUrl` (`Audithelm-V1/workflows/libs/keywordIdeas.js:876`). Rows are sorted by search volume (`Audithelm-V1/workflows/libs/keywordIdeas.js:421`).
- **Semantics:**
  - `searchVolume: null` means no or low data, never 0 (same rule as metrics).
  - All rows carry volume. Only Labs modes (`competitor_ranked`, `gap`) carry `keywordDifficulty`. For `seeds`/`site` rows, get KD with `audithelm_keyword_metrics`.
  - Cache TTL 30 days (`Audithelm-V1/workflows/libs/keywordIdeas.js:11`). A stored set serves a request only when its `limit` ≤ the stored `fetchedLimit`; a larger `limit` makes a new paid call (`Audithelm-V1/workflows/libs/keywordIdeas.js:644`). Served volumes also fill the keyword-metrics cache (`Audithelm-V1/workflows/libs/keywordIdeas.js:197`).
  - `truncated: true` when `minVolume` or `limit` cut rows, or the provider had more rows than were stored (`Audithelm-V1/workflows/libs/keywordIdeas.js:859`).
  - `seedKeyword` is always empty; no endpoint in use returns it (`Audithelm-V1/workflows/libs/keywordIdeas.js:476`, `Audithelm-V1/workflows/libs/keywordIdeas.js:558`).
- **Differences from `specs/archive/AUDITHELM_KEYWORD_IDEAS_BRIEF.md`:**
  1. `seedKeyword` is never filled (brief `specs/archive/AUDITHELM_KEYWORD_IDEAS_BRIEF.md:27`).
  2. No Google Ads policy-keyword filter; only long keywords and duplicates are dropped (`Audithelm-V1/workflows/libs/keywordIdeas.js:465`; brief `specs/archive/AUDITHELM_KEYWORD_IDEAS_BRIEF.md:39`).
  3. The cache key also needs `limit` ≤ `fetchedLimit` (`Audithelm-V1/workflows/libs/keywordIdeas.js:644`; brief `specs/archive/AUDITHELM_KEYWORD_IDEAS_BRIEF.md:35`).
  4. Only served rows fill the metrics cache, not every fetched row (`Audithelm-V1/workflows/libs/keywordIdeas.js:197`; brief `specs/archive/AUDITHELM_KEYWORD_IDEAS_BRIEF.md:35`).
  5. `truncated` is also true when the provider total exceeds the stored rows (`Audithelm-V1/workflows/libs/keywordIdeas.js:859`; brief `specs/archive/AUDITHELM_KEYWORD_IDEAS_BRIEF.md:28`).
  6. Labs modes reserve `limit × $0.00012` before the call, not the actual row count (`Audithelm-V1/workflows/libs/keywordIdeas.js:136`; brief `specs/archive/AUDITHELM_KEYWORD_IDEAS_BRIEF.md:53`).
  7. Labs modes silently use the country when a state/city `location` is given (`Audithelm-V1/workflows/libs/keywordIdeas.js:113`; brief `specs/archive/AUDITHELM_KEYWORD_IDEAS_BRIEF.md:34`).
  8. `seed_cap` counts entries before duplicates are dropped (`Audithelm-V1/workflows/libs/keywordIdeas.js:260`; brief `specs/archive/AUDITHELM_KEYWORD_IDEAS_BRIEF.md:29`).
  9. The Google Ads 12-requests-per-minute limit returns `provider_error`, not its own code (`Audithelm-V1/workflows/libs/keywordIdeas.js:154`; brief `specs/archive/AUDITHELM_KEYWORD_IDEAS_BRIEF.md:37` allows a clear error).
- **Rule impact for spec 05:** `gap` mode is an on-demand `domain_intersection` call (`Audithelm-V1/workflows/libs/keywordIdeas.js:15`). The current rule "It has **no** on-demand `domain_intersection`" (`AGENTS.md`, Hard Constraints) is now wrong and must change.

## GSC tools

- **`audithelm_striking_distance`** (`pal-growth/src/mcp/audithelmTools.js:58`). CLI: `pal-growth audithelm striking-distance [clientId] [--min-impressions 100] [--min-pos 8] [--max-pos 20] [--json]` (`pal-growth/src/cli/audithelmCommand.js:19`). API action: `getSearchConsole` (`pal-growth/src/core/audithelm.js:439`).
  - Inputs: `minImpressions` (default 100), `minPos` (default 8), `maxPos` (default 20), `clientId`. All must be ≥ 0 and `minPos` ≤ `maxPos` (`pal-growth/src/core/audithelm.js:430`). There is no `limit` input.
  - Default bounds hide data on low-traffic sites. On MLC the defaults returned "No Search Console data is stored for this client"; the wide bounds `{"minImpressions":0,"minPos":0,"maxPos":100}` returned 50 rows (`specs/archive/CHAIN.md:18`). Use the wide bounds first, then filter.
  - The "No Search Console data" note appears only when no SC aggregate is stored at all (`pal-growth/src/core/audithelm.js:440`). With stored data and no matching rows, the result is empty lists, not that note.
  - Output with query/page pairs: `{ok,clientId,bounds,groupedByPage:true,period{start,end,property},totals{queries,pages,upsideClicks},pages[{page,upsideClicks,impressions,clicks,queries[{query,clicks,impressions,ctr,position,upsideClicks}]}],note}` (`pal-growth/src/core/audithelm.js:443`). Without pairs: `groupedByPage:false` with separate `pages` and `queries` lists (`pal-growth/src/core/audithelm.js:461`). `upsideClicks = max(0, round(impressions × 0.10 − clicks))` (`pal-growth/src/core/audithelm.js:396`).
  - **Row cap source:** neither pal-growth nor `getSearchConsole` has a `limit` or a 50 cap (`Audithelm-V1/workflows/api.js:425`). The caps are set when AuditHelm stores GSC samples: 25 top queries and 25 top pages (`SAMPLE_LIMIT`, `Audithelm-V1/workflows/gsc.js:96`) and 100 query/page pairs (`QUERY_PAGE_LIMIT`, `Audithelm-V1/workflows/gsc.js:100`). 25 queries + 25 pages = the 50 rows seen on MLC (`groupedByPage:false`). No parameter can raise these caps.
- **`audithelm_triage`** (`pal-growth/src/mcp/audithelmTools.js:54`). Inputs: `all` (bool, default false), `clientId`. Calls `getLatestCheck`, `listFindings`, `getCheckResults`, `getSearchConsole` (`pal-growth/src/core/audithelm.js:383`). Output: `ok`, `clientId`, `clientName`, `check`, `counts{findingsTotal,findingsActive,resultsTotal,resultsShown,byOutcome}`, `findings` (active only), `assignees`, `results` (hides `healthy`/`not_applicable` unless `all`), `resultsFilter`, `searchConsole` (`pal-growth/src/core/audithelm.js:398`). `searchConsole` is compact: totals plus `topQueries`/`topPages` capped at 10 rows, or `null` (`pal-growth/src/core/audithelm.js:366`, `pal-growth/src/core/audithelm.js:44`). CLI: `pal-growth audithelm triage [clientId] [--all] [--json]` (`pal-growth/src/cli/audithelmCommand.js:18`).
  - **`findings[]` subfields** (`Audithelm-V1/workflows/api.js:297-318`): `findingId` (int), `clientId` (int), `reqId`, `status`, `priority`, `ownerGroup`, `assignee`, `dueAt` (yyyy-MM-dd), `notes`, `firstSeenAt`, `lastSeenAt` (yyyy-MM-dd HH:mm), `resolvedAt`, `dismissReason`. There is no title, category, description, evidence, or affected URL; only `reqId` identifies the rule.
  - **`results[]` subfields** (`Audithelm-V1/workflows/api.js:425-437`): `reqId`, `outcome`, `evaluationReason`, `affectedUrls` (text, despite the plural name), `remediationHint`; the top level adds `clientId` and `checkId`.
  - **`reqId` join:** join a finding to its result by `reqId` only. Results belong to the latest complete check and findings persist across checks, so a finding may have no result and a result may have no finding.
  - **Active statuses:** `Open`, `In progress`, `Awaiting client`, `Awaiting platform`; `Resolved` and `Dismissed` are excluded (`pal-growth/src/core/audithelm.js:40-41`). Priorities are exactly `critical_blocker`, `high_impact`, `opportunity`, `information` (`Audithelm-V1/workflows/libs/console/findings.js:5`).
  - **Default outcome filter:** `PASSING_OUTCOMES = ["healthy", "not_applicable"]` are hidden unless `all: true`, which shows every row and sets `resultsFilter: "all"` (`pal-growth/src/core/audithelm.js:43`, `pal-growth/src/core/audithelm.js:396`, `pal-growth/src/core/audithelm.js:412`).
  - **Caps:** findings and results walk up to 50 pages of 100 rows, so up to 5000 rows, with no truncation flag (`Audithelm-V1/workflows/libs/console/util.js:4`, `Audithelm-V1/workflows/api.js:22`). There is no output size guard; large payloads can hit MCP token limits, so save the raw JSON to `.palsync/growth-data/` and read it with `jq`.
  - **Categories:** triage exposes no category. AuditHelm maps exact `reqId` to category in its own code (`Audithelm-V1/workflows/libs/console/util.js:18`, `Audithelm-V1/workflows/libs/console/util.js:20-124`); keys are `crawl`, `links`, `sitemaps`, `onpage`, `structured`, `performance`, `security`, `international`, `google-data`, `ai-social`, `human`, `other`. Prefixes are only a rough guide.

## audithelm_requirements

- **MCP name:** `audithelm_requirements` (`pal-growth/src/mcp/audithelmTools.js:123`). Action `getRequirements` (`Audithelm-V1/workflows/api.js:941`). CLI: none recorded; MCP only.
- **Inputs:** `reqIds` (optional string array, limits the result to those rules), `clientId`. Capped at 300 rows (`API_REQUIREMENT_LIMIT`; `Audithelm-V1/workflows/api.js:37`, `Audithelm-V1/workflows/api.js:957`). The hidden `reqId` `ai-referral-traffic` is excluded (`Audithelm-V1/workflows/libs/console/util.js:109`).
- **Output:** `reqId`, `title`, `sourceUrl`, `method`, `explanation`, `remediationHint` (`Audithelm-V1/workflows/api.js:991-996`), plus `count`.
- **Use:** pair with `audithelm_triage` to name each finding's check and evidence; it carries the title and explanation that triage lacks. Read-only.

## audithelm_update_finding

- **MCP name:** `audithelm_update_finding` (`pal-growth/src/mcp/audithelmTools.js:99`). It changes a finding's status, assignee, or note (statuses include `Dismissed`, which needs `dismissReason`).
- **pal-growth does not use it.** Writing back to AuditHelm is an external change the owner has not approved; `growth-propose` only reads triage and requirements and writes local proposal files.

## Crawl and page tools

- **`audithelm_clients`** (`pal-growth/src/mcp/audithelmTools.js:51`). No inputs. Action `listClients` (`pal-growth/src/core/audithelm.js:171`). Output `clients[]{clientId,name,host,status}` (`pal-growth/src/cli/audithelmCommand.js:81`). CLI: `pal-growth audithelm clients [--json]` (`pal-growth/src/cli/audithelmCommand.js:17`).
- **`audithelm_crawl_pages`** (`pal-growth/src/mcp/audithelmTools.js:66`). Input: `clientId`. Action `getCrawlPages` (`pal-growth/src/core/audithelm.js:173`). Returns all crawl rows of the latest complete audit, with no row cap; `count` is the full count (`Audithelm-V1/workflows/api.js:590`, `Audithelm-V1/workflows/api.js:611`). Row fields include `url`, `statusCode`, `finalUrl`, `title`, plus meta description, canonical, and H1 (`pal-growth/src/cli/audithelmCommand.js:124`, `pal-growth/src/mcp/audithelmTools.js:67`). CLI: `pal-growth audithelm crawl-pages [clientId] [--json]` (`pal-growth/src/cli/audithelmCommand.js:20`).
- **`audithelm_page_facts`** (`pal-growth/src/mcp/audithelmTools.js:117`). Inputs: `url` (optional, exact page URL, trailing slash ignored), `clientId`. Action `getPageFacts` (`pal-growth/src/core/audithelm.js:217`). Output `clientId,checkId,count,truncated,pages[]` with `pageUrl`, `htmlLang`, `viewport`, `headingLevels`, and image/link/hreflang/entity/mixed-content facts (`pal-growth/test/audithelmFixData.test.js:64`, `pal-growth/src/cli/audithelmCommand.js:160`). Server cap 200 rows (`API_FACT_LIMIT`, `Audithelm-V1/workflows/api.js:34`). CLI: `pal-growth audithelm page-facts [clientId] [--url <pageUrl>] [--json]` (`pal-growth/src/cli/audithelmCommand.js:27`).
- **`audithelm_dataforseo`** (`pal-growth/src/mcp/audithelmTools.js:69`). Input: `clientId`. Action `getDataForSeo` (`pal-growth/src/core/audithelm.js:174`). Output `{ok, dataForSeo}`; `dataForSeo` is `null` with no complete monthly snapshot. Fields: `period`, `checkId`, `completedAt`, `backlinks{backlinks,referringDomains,newReferringDomains,lostReferringDomains,rank}`, `pageSpeed[]{url,rank,labState,labScore,labFetchedAt,fieldState,fieldScope,lcpMs,inpMs,cls,lcpRating,inpRating,clsRating}` (`Audithelm-V1/workflows/api.js:773`, re-read at `115f501` on 2026-12-09). Trust `labScore` only when `labState` is `complete`. Field data is CrUX (`Audithelm-V1/workflows/libs/pageSpeed.js:7`): `fieldState` is `pending`/`complete`/`nodata`/`failed`/`skipped`, `fieldScope` is `page`/`origin`/`none` (`origin` = whole-site data), ratings are `good`/`needs_improvement`/`poor`/`empty` (`pageSpeed.js:33-46`). Rows cover the root plus up to five top GSC pages (`pageSpeedPageList`, `pageSpeed.js:55`). Without a workspace PageSpeed key the result is "PageSpeed is not configured for this workspace." (`pageSpeed.js:27`). The response has **no** competitor, AI visibility, LLM mention, maps, or SERP fields (`agentDataForSeoJson`, `api.js:752`), although AuditHelm stores them. Core Web Vitals pass/fail uses field data only (playbook G1.9). CLI: `pal-growth audithelm dataforseo [clientId] [--json]` (`pal-growth/src/cli/audithelmCommand.js:21`).

## Playbook data (Tier A, added 2026-12-09)

Commit: Audithelm-V1 `324da7d`. Live on the development pal only until the Owner deploys
AuditHelm; the deployed endpoint answers with the old shapes until then. All five changes are read-only, cost none, and make no
provider calls. New actions use only the error codes `not_found`, `bad_request`,
`server_error`, and `not_configured`; bad input is `bad_request`. Every call, refused or
not, writes one activity log row with the action and result and no key. Lists page with
`offset` (default 0) and `limit` (default 1000, max 5000) and return the real stored
`total` plus `truncated`. A field AuditHelm does not store is `null`, never invented.

- **`getSearchConsole`** (changed; MCP `audithelm_striking_distance` and `audithelm_triage` read
  it unchanged). New optional input `window`: `latest` (default), `prior`, `yoy`, or `all`;
  any other value is `bad_request`. `prior`/`yoy` prefer the row of the same sync
  (`importId`) as the newest `latest` row. The response keeps every baseline key and adds, per
  window object: `devices`, `countries`, `searchAppearance` (bare lists of
  `{label,clicks,impressions}` with stored string values; empty cell = `[]`) and
  `period{start,end}`. A top-level `period{start,end,property}` is added. `window:"all"` also
  returns top-level `windows{latest,prior,yoy}`, each a window object or `null`. No stored
  window: `searchConsole` is `null`. Each window object also adds `brandSplit`
  (`{branded{clicks,impressions},nonBranded{clicks,impressions}}` or `null`) and
  `brandSplitNote` (string; `""` when a split is present). A window written before the split
  existed reads `brandSplit: null` with note `not_synced`; a stored note names the reason
  (`before_2026_02_21`, `not_eligible`, `quota`, `provider_error`). No baseline key is removed.
- **`getSearchConsoleDaily`** (new; MCP `audithelm_gsc_daily`). Inputs: `clientId`, `start`,
  `end` (`yyyy-MM-dd`, required; bad date or `start` after `end` is `bad_request`),
  `offset`, `limit`. Output: `clientId`, `clientName`, `period{start,end,property}`,
  `property`, `fetchedAt`, `rows[]` of `{date,clicks,impressions,ctr,position}` date-ascending
  (`ctr`/`position` are strings, as in `getSearchConsole`), `total`, `truncated`. `total` is
  the stored `gscDailyRows` count for the client and range.
- **`getIndexStatus`** (new; MCP `audithelm_index_status`). Inputs: `clientId`, `offset`,
  `limit` (page `inspections` only). Output: `clientId`, `clientName`, `sitemaps[]`,
  `inspections[]`, `fetchedAt`, `period{start,end,property}`, `total`, `truncated`.
  `sitemaps[]` fields: `path,type,lastSubmitted,lastDownloaded,errors,warnings,contents,isPending`
  — `contents` is not stored (`null`), `errors`/`warnings`/`isPending` are `null` when the
  stored row lacks them. `inspections[]` fields: `url,verdict,coverageState,robotsTxtState,
  indexingState,pageFetchState,googleCanonical,userCanonical,lastCrawlTime,mobileUsability,
  richResults,richVerdict,richTypes,richIssues` — `robotsTxtState` and `mobileUsability` are
  not stored (`null`); the rest read as stored or `null`. Data comes from the newest
  `searchConsoleImports` row holding each list (`importedAt` becomes `fetchedAt`). No stored
  data: empty lists, `total: 0`, not an error.
- **`getDataForSeo`** (changed; MCP `audithelm_dataforseo`). Keeps every existing field and adds
  inside `dataForSeo`: `referringDomains[]`, `competitors[]`, `serpObservations[]`, `maps[]` —
  every stored `dataforseoItems` row of that kind for the same snapshot (no silent cap).
  `referringDomains[]`: `domain,rank,backlinks,firstSeen,lastSeen,lostDate,spamScore`
  (`rank` is the stored domain rank; `firstSeen` is the provider first-seen date or `null`;
  `lastSeen`, `lostDate`, `spamScore` are not stored: `null`). `competitors[]`: `domain,rank,intersections,etv,avgPosition,
  keyword,url,searchVolume,fetchedAt`. `serpObservations[]`: `rank,keyword,sampleItemId,
  providerTaskId,status,aiOverviewState,itemTypes` (stored JSON list, raw), `pollCount,
  errorCount,fetchedAt`. `maps[]`: `keyword,rank,position,gbpName,rating,reviewCount,
  fetchedAt` (`gbpName`/`rating`/`reviewCount` are not stored: `null`). The current writer
  stores only `referring_domain` and `maps_rank`; `competitor`/`serp_observation` rows are
  legacy and read empty on new snapshots.
- **`getAiVisibility`** (new; MCP `audithelm_ai_visibility`). Inputs: `clientId`, `month`
  (optional `yyyy-MM`; bad shape is `bad_request`), `offset`, `limit` (page `results`).
  Output: `clientId`, `clientName`, and `run` — `null` when the client has no run. `run`:
  `runId,month,status,engines[],startedAt,completedAt,mentionClient,mentionCompetitors,
  mentionsFetched,keywordCount,llmKeywordCount,competitorCount,results[],total,truncated`.
  `engines[]` holds `{engine}` objects for the engines present in the run's results
  (`ai_overview`, `ai_mode`, `chat_gpt`, `mentions`). `results[]`: `engine,keyword,brandCited`
  (bool, stored `cited` = `yes`), `citedUrl,domain,position,brandNamed,competitorsNamed,
  fetchedAt,answerText,sourcesJson` — `brandNamed`/`competitorsNamed` are not stored
  separately (`null`); `mentions` engine rows put the mention count in `position` and the
  target host in `keyword`. The newest run excludes `superseded` runs.

## Playbook data (spec 2: backlinks and crawl link facts, added 2026-12-09)

Commit: Audithelm-V1 `c8d580c`. Live on the development pal only until the Owner deploys AuditHelm.

- **`getBacklinks`** (new, paid; MCP `audithelm_backlinks`, not wired in pal-growth yet). Inputs: `clientId`,
  `mode` (`live` default, `new`, `lost`; other values are `bad_request`), `limit` (default 200, clamped to
  1..1000), `refresh` (bool, default false). Calls DataForSEO `POST /v3/backlinks/backlinks/live` for the client
  host (`live` → status `live`; `new` → status `live` + filter `is_new = true`; `lost` → status `lost`). Output:
  `clientId`, `mode`, `total` (provider total count), `truncated`, `anchorMix{branded,url,generic,exact,other}`
  (counts over the returned rows; first match wins in the order url, branded, exact, generic, other), `cost`,
  `fromCache`, `fetchedAt`, `rows[]` of `urlFrom, domainFrom, urlTo, anchor, dofollow,
  rel{nofollow,sponsored,ugc}, domainFromRank, pageFromRank, backlinkSpamScore, firstSeen, lastSeen, isLost,
  linksCount, domainFromCountry, domainFromOrganicEtv`. A value the provider does not return is `null`; the
  backlinks endpoint does not return `domainFromOrganicEtv` today, so it is `null`. `exact` = anchor equals a
  keyword of the client AI or maps keyword list. `url` = anchor holds the client host or starts with
  `http`/`www.`. `branded` = anchor holds the client name.
  - Cost: $0.024 per call + $0.000036 per row (about $0.0244 for 10 rows, measured). The reserve is
    $0.03 + $0.00004 × `limit`, closed with the reported cost.
  - Cache: 30 days per workspace, client, `mode`, and host (`backlinkSets`). A hit needs `limit` not above the
    cached fetch size; it returns `fromCache: true`, `cost: 0`, and the stored `fetchedAt`. `refresh: true`
    always calls the provider and replaces the cached set.
  - Caps: each provider call writes a `keywordMetricCalls` row (`callKind: "backlinks"`), so it shares the
    client cap (`keywordMetricsMonthlyCapUsd`, default $2) with the keyword tools and counts against the
    workspace cap. Errors: `spend_cap_client`, `spend_cap_workspace`, `not_configured`, `provider_error`,
    `not_found`, `bad_request`. Every call writes one activity log row.
- **`getCrawlPages`** (changed). Each row adds `clickDepth` (fewest internal links from the home page `/` over the
  crawled pages' internal paths; `0` for the home page; `null` when no crawled page links to it — this includes
  probe and asset rows), `inlinks` (number of other crawled pages that link to its path; each source page counts
  once), and `inSitemap` (bool). Computed when read from the full crawl, so older checks have them too. Limit:
  each page's internal path list is stored clipped to 1500 characters, so `inlinks` is a lower bound on
  link-heavy sites.
- **`getLatestCheck`** (changed). The check object adds `tlsExpiresAt`, always `null`: the platform cannot read a
  certificate expiry date.

## Playbook data (spec 3: GSC query x page rows and brand split, added 2026-12-09)

Audithelm-V1 commits: `fa08c53`, `0226eea`, `a472a5c`. Live on the development pal only until the Owner deploys AuditHelm.

- **`getSearchConsoleRows`** (new; MCP `audithelm_gsc_rows`, not wired in pal-growth yet).
  Inputs: `clientId`, `start`, `end` (`yyyy-MM-dd`, required), `dimensions` (subset of
  `query`, `page`, `date`, `device`, `country`; default `["query", "page"]`), `type`
  (`web` default, `image`, `video`, `news`, `discover`, `googleNews`, `webMultimodal`),
  `brand` (`all` default, `branded`, `nonBranded`), `offset` (default 0), `limit`
  (default 1000, clamped to 1..25000). Output: `clientId`, `period{start,end,property}`,
  `source` (`archive` | `live`), `total` (matching row count on the archive path, `null` on
  the live path), `truncated`, `rows[]`. Each row carries one key per requested dimension
  plus `clicks`, `impressions`, `ctr`, `position` (numbers; `position` is `null` when Google
  omits it, as for `discover`/`googleNews`); archive rows also carry `month` (`yyyy-MM`) and
  `brandClass` (`branded`, `nonBranded`, or `""` when Google did not classify the month).
  - Archive path: when `dimensions` is exactly `["query", "page"]` (either order), `type` is
    `web`, `start` is the first day of a month and `end` the last day of a month, and every
    month in the range has an archived summary row (`gscQueryPageRows`), the rows come from
    the archive — sorted by month, then clicks descending; `brand` filters on `brandClass`;
    `offset`/`limit` page the matching rows; `truncated` is true when any included month
    reached the 25,000-row archive cap; and no Google call is made.
  - Live path: otherwise one `searchAnalytics.query` POST answers, with `startRow = offset`
    and `rowLimit = limit`; a `branded`/`nonBranded` request adds a
    `dimensionFilterGroups` filter `{dimension:"brandedClassification", operator:"equals",
    expression:"BRANDED"|"NON_BRANDED"}`. `truncated` is true when the page filled `limit`.
    A live `start` more than 16 months before today is `bad_request`.
  - Errors: `bad_request` (bad date, `start` after `end`, unknown or repeated dimension,
    unknown `type` or `brand`, live start over 16 months back), `not_configured` (no GSC
    property mapping for the client, or no usable Google token), `gsc_row_limit` (Google
    quota/rate answer: 403 `quotaExceeded` or 429), `provider_error` (any other Google
    failure; the raw Google error body is never returned), `not_found`. Every call, refused
    or not, writes one activity log row with the action and result and no key.
- **Archive fill.** Each "Sync now" and each daily sync fills `gscQueryPageRows` with the
  16 newest complete months, newest first, one month per job step. A Google quota answer
  stops the fill with `gsc_row_limit` (activity `gsc.archive.failed`); the sync still ends
  `connected` and the next sync starts at the first missing month. An ineligible property
  gives unclassified months (`brandClass` `""`), so `brand:"branded"` on the archive path
  returns no rows for it. Archive rows are read for the client's current GSC property only.
- **`getSearchConsole`** (changed). Each window object adds `brandSplit` and
  `brandSplitNote` as described in the Tier A section above; all baseline keys stay.

## Playbook data (spec 4: AI panel, generative AI scope, CSV imports, added 2026-12-10)

Audithelm-V1 commits: `c1fd297`, `33139b1`, `3d6b282`, `99bd534`. Development pal only until the Owner deploys.
MCP names chosen by pal-growth: `audithelm_ai_panel_set`, `audithelm_ai_panel`, `audithelm_import_report`,
`audithelm_imported_report`. Error codes are the existing ones (`not_found`, `bad_request`, `not_configured`,
`provider_error`, `server_error`). Every call writes one activity row with no key and no CSV text.

- **`setAiPanel`**: `clientId`, `prompts[]` (1..20 strings, 1..300 characters after trim, no duplicates). Replaces the
  panel. Returns `panelVersion`, `prompts[{promptId, text}]` (`promptId` = 1-based position), `changed`. The same list
  returns `changed: false` and the same version; any other list adds 1 (first panel is 1). Old versions stay stored.
- **`getAiPanel`**: `clientId`. Returns `panelVersion`, `prompts[]`, `updatedAt`; `panelVersion: 0` and `prompts: []`
  when no panel exists.
- **Monthly run**: a client with a panel asks ChatGPT, Perplexity and Gemini each prompt (no old per-keyword ChatGPT
  step). Target: at most $2 per client per month; the workspace cap still stops calls. Not yet proven live (B6-4 open).
- **`getAiVisibility`**: new optional `panelVersion`. With a panel, `run.panel` is `{panelVersion, engines[{engine,
  engineState}], results[], skipped}`; each result has `promptId, engine, brandNamed, brandCited, citedUrls[],
  descriptionText (first 500 characters), competitorsNamed[], runAt`. `engineState`: `ok`, `failed`, `capped`,
  `unsupported`. Old keys do not change.
- **`getSearchConsoleRows`**: new `scope` (`search` default, `generativeAi`). `generativeAi` is always live, returns
  `clicks, impressions, ctr` (no `position`, no `query` dimension), `type` `web`, `webMultimodal` or `discover`; data
  starts 2026-05-18 (`period.startAdjusted: true` when moved). Any other scope returns `bad_request`.
- **`importReport`**: `clientId`, `kind` (`bing_ai_performance` | `gsc_links`), `csv` (first row is the header),
  optional `start`/`end` (`yyyy-MM-dd`). Stores at most 1,000 rows; a re-import of the same client, kind and period
  replaces. Returns `kind, period, rowCount, stored, truncated, importedAt`. An unknown header returns `bad_request`.
  Header sets come from documentation; real exports are not yet checked (I-3 open).
- **`getImportedReport`**: `clientId`, `kind`, optional `start`, `end`, `offset`, `limit` (default 100, 1..1000).
  Returns `kind, period, columns[], rows[], rowCount, total, truncated, importedAt`; no import returns `rows: []`.

## Bing Webmaster (spec 5, added 2026-12-10, Audithelm-V1 `e8a73ff`)

The workspace needs the Pal Manager setting `bingApiKey`; without it every action returns `not_configured`. The client
site must be verified in the Bing account, else `provider_error`. Other errors: `not_found` (client), `bad_request`.

| Action | Params | Result |
|---|---|---|
| `getBingSitemaps` | `clientId` | `site`, `sitemaps[{url, status, lastCrawled (UTC), urlCount}]`, `fetchedAt` |
| `getBingQuota` | `clientId` | `site`, `dailyQuota`, `monthlyQuota` |
| `submitBingSitemap` | `clientId`, `url` | `site`, `submitted` (1) |
| `submitBingUrls` | `clientId`, `urls[]` (1..10) | `site`, `submitted`, `dailyQuotaBefore` |

Submitted URLs must be on the client's own domain (`www` and bare host match), else `bad_request` before any Bing call.
`submitBingUrls` stops with `provider_error` when the daily quota is below the list size. No cost. Every call is logged.

## Checklist and target keywords (added 2026-12-21)

Free. Writes run only when the owner asks in the current conversation; no proposal. Tests use mocks; live reads of
`listChecklist` match this shape. The keyword actions were not published on 2026-12-21 (live answer: `unknown_action`).

- **Checklist item:** `itemId`, `title`, `section`, `period`, `status` (`open`, `done`, `N/A`), `evidence`, `notes` (added 2026-12-22), `date`, `updatedBy`,
  `source`, `rev`, `doneWhen`, `ownerOnly`, `periodKind`, `estimateHours`, optional `suggested{result,auditDate,failingReqIds}`.
- **`listChecklist`** `{clientId, offset?, limit?=100}` and **`getChecklistItem`** `{clientId, itemId, period}` (MCP `audithelm_checklist`).
- **`setChecklistItem`** `{clientId, itemId, period, status, evidence, notes?, rev}` (MCP `audithelm_set_checklist_item`). Errors: `bad_request`,
  `not_found`, `owner_only`, `conflict` (current `item` with fewer fields: no title, section, or other definition fields).
  Omitted `evidence` clears the stored text. Omitted `notes` stay; `""` clears them; the maximum is 5000 characters. A version without
  notes ignores the field, so the client reports `notes_not_saved` when the answer has no `notes`.
- **Keyword:** `id`, `phrase`, `status` (`proposed`, `approved`, `rejected`), `source`, `searches`, `cpc`, `intent`, `score`,
  `targetPage`, `gscPosition`, `createdAt`, `updatedAt`. A value that is not stored is `null`.
- **`listTargetKeywords`** `{clientId, status?, offset?=0, limit?=100}` returns `topics`, `keywords`, `offset`, `limit`, `total`
  (after the filter), `truncated` (MCP `audithelm_target_keywords`).
- **`addTargetKeyword`** `{clientId, phrase}` returns `result` (`added` or `exists`) and `keyword` (MCP `audithelm_add_target_keyword`).
- **`setTargetKeywordStatus`** `{clientId, id, from, to}` returns `keyword` (MCP `audithelm_set_target_keyword_status`). Permitted: proposed to
  approved, proposed to rejected, approved to rejected, rejected to proposed.
- **`setKeywordTopics`** `{clientId, topics}` (JSON array, maximum 5, `[]` clears) returns `topics` (MCP `audithelm_set_keyword_topics`).
- Keyword errors: `bad_request`, `bad_keyword`, `not_found`, `conflict` (current `keyword`), `inactive_client`.

## Limits and costs

| Item | Value | Source |
|---|---|---|
| Keywords per `audithelm_keyword_metrics` call | 1000 | `Audithelm-V1/workflows/libs/keywordMetrics.js:6` |
| Seeds per `audithelm_keyword_ideas` call | 20 | `Audithelm-V1/workflows/libs/keywordIdeas.js:5` |
| `limit` for ideas | default 200, max 1000 | `Audithelm-V1/workflows/libs/keywordIdeas.js:6` |
| Keyword length | 80 characters, 10 words | `Audithelm-V1/workflows/libs/keywordMetrics.js:7` |
| Cache TTL (both tools) | 30 days | `Audithelm-V1/workflows/libs/keywordMetrics.js:9` |
| Metrics cost | $0.09 if any volume miss + $0.012 + $0.00012 × KD keywords | `Audithelm-V1/workflows/libs/keywordMetrics.js:13`, `Audithelm-V1/workflows/libs/keywordMetrics.js:99` |
| Ideas cost, `seeds`/`site` | $0.09 per call | `Audithelm-V1/workflows/libs/keywordIdeas.js:137` |
| Ideas cost, `competitor_ranked`/`gap` | $0.012 + $0.00012 × `limit` (reserved) | `Audithelm-V1/workflows/libs/keywordIdeas.js:16`, `Audithelm-V1/workflows/libs/keywordIdeas.js:136` |
| Cache hit | $0 (`fromCache: true`) | `Audithelm-V1/workflows/libs/keywordIdeas.js:217` |
| Client monthly cap (both tools share it) | `clients.keywordMetricsMonthlyCapUsd`, default $2 | `Audithelm-V1/workflows/libs/keywordMetrics.js:12`, `Audithelm-V1/workflows/libs/keywordMetrics.js:425`, `Audithelm-V1/workflows/libs/keywordIdeas.js:139` |
| Workspace monthly cap | `dataforseoMonthlyCapUsd`; absent or ≤ 0 blocks every paid call | `Audithelm-V1/workflows/libs/dfsCap.js:8`, `Audithelm-V1/workflows/libs/dfsCap.js:88` |
| Google Ads rate | 12 requests per minute, else `provider_error` "retry in N seconds" | `Audithelm-V1/workflows/libs/keywordMetrics.js:534` |
| GSC samples | 25 queries, 25 pages, 100 query/page pairs | `Audithelm-V1/workflows/gsc.js:96`, `Audithelm-V1/workflows/gsc.js:100` |

Cap errors:
- `spend_cap_client`: "the client keyword metrics cap was reached" (`Audithelm-V1/workflows/libs/keywordMetrics.js:107`, `Audithelm-V1/workflows/libs/keywordIdeas.js:143`).
- `spend_cap_workspace`: "the workspace monthly DataForSEO cap was reached" (`Audithelm-V1/workflows/libs/keywordMetrics.js:111`, `Audithelm-V1/workflows/libs/keywordIdeas.js:147`).
- Other codes: `not_found`, `not_configured` ("DataForSEO credentials are not configured"), `bad_keyword`, `keyword_cap`, `seed_cap`, `bad_mode`, `bad_domain`, `bad_location`, `provider_error` (`Audithelm-V1/workflows/libs/keywordMetrics.js:47`, `Audithelm-V1/workflows/libs/keywordMetrics.js:51`, `pal-growth/src/core/audithelm.js:27`).

## Discovery

- **Discovery:** yes (audithelm_keyword_ideas: seeds, site, competitor_ranked, gap)
- Source: `pal-growth/src/mcp/audithelmTools.js:85`, `Audithelm-V1/workflows/libs/keywordIdeas.js:231`.

## Sources

- pal-growth (this repo): `pal-growth/src/mcp/audithelmTools.js`, `pal-growth/src/core/audithelm.js`, `pal-growth/src/cli/audithelmCommand.js`, `pal-growth/src/mcp/server.js`, `pal-growth/test/audithelm.test.js`, `pal-growth/test/audithelmFixData.test.js` — moved from palsync `main` `7804a61` (the keyword tools landed in palsync `main` `caa6374`).
- Audithelm-V1 `main` `95470b9`: `Audithelm-V1/workflows/api.js`, `Audithelm-V1/workflows/libs/keywordMetrics.js`, `Audithelm-V1/workflows/libs/keywordIdeas.js`, `Audithelm-V1/workflows/libs/dfsCap.js`, `Audithelm-V1/workflows/gsc.js`.
- Brief: `specs/archive/AUDITHELM_KEYWORD_IDEAS_BRIEF.md`. MLC session evidence: `specs/archive/CHAIN.md:18`.
- Live calls: skipped (tool not exposed in session), 2026-12-04.
