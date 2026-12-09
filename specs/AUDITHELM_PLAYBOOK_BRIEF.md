# Brief — AuditHelm data for the SEO playbook

Audience: the agent that builds AuditHelm features in `/home/wushi/Projects/PalBuilder/Audithelm-V1` (read at `main` `115f501`, 2026-12-09). pal-growth calls the AuditHelm agent API through `pal-growth/src/core/audithelm.js` and exposes each action as an `audithelm_*` MCP tool. Reuse the existing patterns: `agentStarted`/`agentDone`, `agentRefuse` error codes, `pagedRecords`, `agentCappedRecords` with a `truncated` flag, `dfsCap` spend caps, and the activity log.

Status: proposed by the pal-growth owner. pal-growth specs 47-50 use this contract (48 wires the tools). The playbook gates are named in brackets (for example [G3.9]); they come from the pal-growth SEO playbook, Part 5.

## Outcome

An SEO agent can run every data step of the playbook from AuditHelm, with no manual export, where Google, Bing, or DataForSEO allow it. Where a provider has no API, AuditHelm accepts the owner's CSV export and serves it through the same agent API.

## Rules for every new action

- Read-only, except `importReport` (owner upload). No action spends money unless the brief says so; paid actions go through `dfsCap` and the client monthly cap and return `cost`.
- Each response carries `period{start,end}` (or `fetchedAt`) so pal-growth can date every number.
- Lists page with `offset` + `limit` (default 1000, max 5000) and return `total` and `truncated`. No silent caps.
- New error codes only where listed. Keep `not_found`, `not_configured`, `bad_request`, `server_error`.
- Keep the existing actions and field names unchanged. Add fields; do not rename them.

## Tier A — expose data AuditHelm already stores (no new provider calls)

| # | Action / MCP tool | Data | Stored today in | Gate |
|---|---|---|---|---|
| A1 | `getSearchConsole` + new input `window`: `latest` (default) \| `prior` \| `yoy` \| `all` | The prior and year-earlier windows. Today only `windowKind = "latest"` returns. | `gscAggregates` (`workflows/api.js:465`, `workflows/gsc.js:68`) | G0.5, G6.5 |
| A2 | `getSearchConsole` output adds `devices`, `countries`, `searchAppearance` | The dimension samples of the latest window. | `deviceJson`, `countryJson`, appearance column (`workflows/gsc.js:11`, `workflows/gsc.js:881-884`) | G1.12, G6.1 |
| A3 | `getSearchConsoleDaily` -> `audithelm_gsc_daily` | Daily clicks, impressions, CTR, position for a date range. | `gscDailyRows` (`workflows/gsc.js:735`) | G6.4, G6.9 (update and data-fault windows) |
| A4 | `getIndexStatus` -> `audithelm_index_status` | `sitemaps.list` result (path, lastSubmitted, lastDownloaded, errors, warnings, contents) and the stored URL inspections (url, verdict, coverageState, robotsTxtState, indexingState, pageFetchState, googleCanonical, userCanonical, lastCrawlTime, mobile usability, rich result items). | `sitemapsJson`, `urlInspectionJson` (`workflows/gsc.js:21`, written at `workflows/gsc.js:1779`) | G1.6, G1.8, G1.10, G1.13, G4.15 |
| A5 | `getDataForSeo` output adds `referringDomains[]` | The stored top referring domains (domain, rank, backlinks, firstSeen, lostDate, spam score if stored). Today 10 rows (`REFERRING_LIMIT`). | `dataforseoItems` kind `referring_domain` (`workflows/dataforseo.js:61`, `workflows/dataforseo.js:428`) | G5.4, G5.7 |
| A6 | `getDataForSeo` output adds `competitors[]`, `serpObservations[]`, `maps[]` | The rows behind `competitorCount`, `serpObservationCount` (`workflows/api.js:761-762`) and the Local maps step (keyword, rank, GBP name, rating, review count). | `dataforseoItems` (`workflows/dataforseo.js:29`, `workflows/dataforseo.js:351`) | G0.7, G3.3, G3.8, A.1 |
| A7 | `getAiVisibility` -> `audithelm_ai_visibility` | The newest monthly run (or `month` input): status, engines, per-prompt rows (prompt/keyword, engine, brand named, brand cited, cited URL, position, competitors named), mentions counts. | `aiVisibilityRuns`, `aiVisibilityResults` (`workflows/libs/aiRunCore.js:13`, `workflows/libs/aiRunCore.js:56-61`, `workflows/libs/aiRunCore.js:72`) | Q5, G6.1, growth-measure AI snapshot rule |
| A8 | `listReports` -> `audithelm_reports` | Already an API action (`workflows/api.js:101`, `workflows/api.js:520`). pal-growth only needs the MCP tool; no AuditHelm change. | `reports` | G6.7 |

**Why Tier A first:** the pal-growth `seo-direction` skill reads competitor, AI citation, LLM mention, and maps data from `audithelm_dataforseo`, but `agentDataForSeoJson` (`workflows/api.js:752`) returns only `backlinks` and `pageSpeed`. Until A6 and A7 ship, those steps record `no data`, and the `growth-measure` AI snapshot rule cannot pass.

## Tier B — new data collection

### B1. Full query x page export [G0.5, G3.9, Q2, G6.5]

- Action `getSearchConsoleRows` -> `audithelm_gsc_rows`. Inputs: `start`, `end` (max 16 months back), `dimensions` (subset of `query`, `page`, `date`, `device`, `country`), `type` (`web` default, `image`, `video`, `news`, `discover`, `googleNews`, `webMultimodal`), `brand` (`all` \| `branded` \| `nonBranded`), `offset`, `limit`.
- Collection: Search Analytics API `searchAnalytics/query` with `rowLimit` up to 25,000 and `startRow` paging ([API doc](https://developers.google.com/webmaster-tools/v1/searchanalytics/query)). Store one monthly `query,page` table per property; backfill 16 months on first sync. Keep the 25/25/100 samples for the existing actions.
- Limits to respect: 1,200 queries per minute per site and per user ([limits](https://developers.google.com/webmaster-tools/limits)); 50,000 Performance rows per day per search type per property (secondary source, verify against [Usage Limits](https://developers.google.com/webmaster-tools/limits)). Return `truncated: true` when Google's daily row limit cut the table.
- Error: `gsc_row_limit` when the daily row limit stops a backfill (resume next day).

### B2. Branded split [G6.1, G6.9]

- Search Analytics API `brandedClassification` dimension/filter (added 2026-11-16, [Google blog](https://developers.google.com/search/blog/2026/11/search-analytics-api-update)). Only eligible properties get rows; return `brandSplit: null` with `note` for others. Add `branded` and `nonBranded` totals to A1 windows.

### B3. Generative AI report [G6.1, M4, M5]

- **No API as of 2026-12-09:** the Search Analytics API `type` values do not include generative AI data, and Google's 2026-12-01 post describes only Search Console UI reports ([post](https://developers.google.com/search/blog/2026/12/search-generative-ai-insights)). Verify again before you build.
- Build an owner upload: action `importReport` with `kind: "gsc_gen_ai"` (CSV export of the Search generative AI performance report: date/page/query rows with AI impressions, AI clicks, AI CTR as exported). Reuse `searchConsoleImports` (`workflows/crawl.js:5220`). Read with `getImportedReport` -> `audithelm_imported_report` (`kind`, `period`, `rows`, `importedAt`).
- When Google adds an API, switch collection and keep the same read action.

### B4. Bing Webmaster [G0.4, G1.10, M6]

- Sitemap submit and URL submit exist in the Bing Webmaster API ([Microsoft Learn](https://docs.microsoft.com/bingwebmaster)); sitemap status methods are not confirmed (verify in the `IWebmasterApi` reference).
- **AI Performance has no API as of 2026-12-09** (Microsoft Q&A, [thread](https://learn.microsoft.com/en-us/answers/questions/5780844/bing-webmaster-tools-ai-performance-report-is-ther)). Use `importReport` with `kind: "bing_ai_performance"` (citations, grounding queries, cited pages, as exported).
- New connection: Bing API key per workspace, stored like the PageSpeed key. Error `bing_not_configured`.

### B5. Backlink list with anchors [G5.4, G5.5, G5.6, G5.7] (pal-growth item 7)

- Action `getBacklinks` -> `audithelm_backlinks`. Inputs: `mode` (`live` default \| `new` \| `lost`), `limit` (default 200, max 1000), `refresh` (default false), `clientId`.
- Collection: DataForSEO `POST /v3/backlinks/backlinks/live` (one row per referring page; duplicates counted in `links_count`) ([docs](https://docs.dataforseo.com/v3/backlinks/backlinks/live/)). Price: $0.024 per request + $0.000036 per row, so 1000 rows = about $0.06 ([pricing](https://dataforseo.com/pricing/backlinks/backlinks), checked 2026-12-09). Cache 30 days. Go through `dfsCap`; return `cost` and `fromCache`.
- Row fields: `urlFrom`, `domainFrom`, `urlTo`, `anchor`, `dofollow`, `rel` (`sponsored`/`ugc`/`nofollow` flags), `domainFromRank`, `pageFromRank`, `backlinkSpamScore`, `firstSeen`, `lastSeen`, `isLost`, `linksCount`, `domainFromCountry`, plus `anchorMix{branded,url,generic,exact,other}` (classify against the client name and host) for G5.5.
- Also return `domainFromOrganicEtv` when the provider returns it at no extra cost (G5.4 traffic check); else `null`.
- Errors: the keyword-metrics cap codes (`spend_cap_client`, `spend_cap_workspace`, `provider_error`).
- Owner fallback for the GSC Links report (no API, [secondary source](https://www.gscmcpserver.com/blog/google-search-console-api-guide)): `importReport` with `kind: "gsc_links"`.

### B6. Fixed AI visibility panel [Q5, G6.3] (pal-growth item 8)

- AuditHelm already runs monthly AI visibility with engines `ai_overview`, `ai_mode`, `chat_gpt`, and `mentions` (`workflows/libs/aiRunCore.js:56-61`). Add:
  - A fixed prompt set per client: `setAiPanel` (up to 20 prompts, owner-approved, versioned; changing a prompt starts a new `panelVersion`).
  - Engines missing for the playbook panel: **Perplexity** and **Gemini**. Add them if DataForSEO (or another provider in `dfsCap`) offers them; else mark each `engineState: "unsupported"`.
  - Per result: `promptId`, `engine`, `brandNamed`, `brandCited`, `citedUrls[]`, `descriptionText` (first 500 characters of the brand description, for the accuracy check), `competitorsNamed[]`, `runAt`.
- Read through A7 with `panelVersion`. Quarterly cadence is the playbook default; monthly is allowed.

### B7. Crawl additions [G3.5, G3.7, G1.14]

- Add `clickDepth` and `inlinks` (internal inlink count) to `getCrawlPages` rows, and `inSitemap` (bool). This gives orphans and depth for the full crawl, not the 200-row `getPageFacts` cap.
- Add `tlsExpiresAt` to the latest check header (one certificate read per host).

## Out of scope for AuditHelm

- Manual Actions and Security Issues: no API found (inference from the API resource list; verify). pal-growth keeps them as owner checks.
- Server or CDN bot logs (Q3): pal-growth defers this until a log source exists.
- IndexNow pings: pal-growth sends them after an approved production publish.

## Delivery order

1. Tier A (A1-A8). No provider cost. Unblocks `seo-direction`, `growth-measure`, and the scorecard.
2. B5 backlinks and B7 crawl additions.
3. B1 full query x page and B2 branded split.
4. B6 panel engines and B3/B4 imports.
5. B4 Bing API connection.

## Hand-back to pal-growth

For each shipped action, record in `pal-growth/specs/AUDITHELM_CONTRACT.md`: action name, MCP tool name, inputs, output fields, limits, cost, error codes, and the Audithelm-V1 commit. pal-growth then adds the tool in `src/mcp/audithelmTools.js`, the client call in `src/core/audithelm.js`, a CLI subcommand, and tests.
