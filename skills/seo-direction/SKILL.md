---
name: seo-direction
description: Strategic SEO, keyword discovery and validation (AuditHelm keyword ideas + metrics), query qualification, competitor gap discovery, and multi-page tiering using AuditHelm (GSC + AI visibility + crawl) and live web search. Run BEFORE growth-propose or cro. Writes or updates STRATEGY.md.
---

# `seo-direction` — Strategic SEO & Growth Direction

Establish the site-wide SEO and growth strategy in `STRATEGY.md` before running `growth-propose` or `cro`.

## Hard Rules

- **Write target:** Only write or update `STRATEGY.md` / `STRATEGY.draft.md` (using `.agents/growth-templates/STRATEGY.template.md`), `.palsync/growth-keywords.json` (Step 3), `- **Stale:**` lines in touched open `proposals/*.md` (Step 8), and raw telemetry under `.palsync/growth-data/`. Never edit site code (`pages/`, `fragments/`, `styles/`, `workflows/`, `scripts/`, `scripts/`, `pal.json`, `sitemap.xml`).
- **Shared rules:** AuditHelm limits: see `.agents/growth-templates/STRATEGY.template.md` (AuditHelm Telemetry Limits). Analytics rule and profile rule: see the `pal-growth` block in `CLAUDE.md`. When any AuditHelm source returns nothing, write `no data` and the tool name in `STRATEGY.md`.
- **Bulk data rule:** Save raw AuditHelm tool output to `.palsync/growth-data/<YYYY-MM-DD>/<tool>.json` (CLI fallback: `pal-growth audithelm <command> --json > .palsync/growth-data/<YYYY-MM-DD>/<tool>.json`). Read only summaries (counts, top rows, filtered rows via `jq` or a short script); never paste a full crawl or full idea set into the reply. `.palsync/growth-data/` is companion state (never under `.palsync/cache/`); tell the owner it can be git-ignored.
- **Checkpoints:** After each of Steps 3–7, write that step's section immediately to `STRATEGY.draft.md` (or update `STRATEGY.md` in place), then rename `STRATEGY.draft.md` to `STRATEGY.md` at Step 8. On a re-run in the same session or after a context reset, resume from the last written section.
- **Safe CLI rule:** Never run `palsync` sync/server commands from bash; use `pal_*` MCP tools (see the block). Offline helpers (`pal-growth audithelm ...`, `pal-growth seo ...`) only when needed.

---

## Step 1: Prerequisites (Read Context First)

0. **Business profile gate:** Follow the profile rule in the `pal-growth` block in `CLAUDE.md`. If `.palsync/growth-profile.json` is missing, ask one grouped question (`businessType`: `b2b-saas` | `local-service` | `ecommerce` | `professional-services` | `publisher` | `other`; `salesMotion`: `sales-led` | `product-led` | `hybrid` | `call-or-visit` | `checkout`; `primaryConversion`: `book-demo` | `start-trial` | `sign-up` | `request-quote` | `call` | `purchase` | `subscribe` | `other`; `market`: `{level: global|country|state|city, value}`; optional `dealSize`) and write `.palsync/growth-profile.json` (`version: 1`, `confirmedAt: YYYY-MM-DD`; tell the owner to commit it; never write it into `.agents/product-marketing.md` or `.palsync/cache/`). **HARD STOP** only if the owner does not answer.
1. Read `.agents/product-marketing.md`.
   - **HARD STOP if missing:** Stop immediately. Say that `.agents/product-marketing.md` is missing and that the `product-marketing` skill makes it (or `growth-init` on a first setup). Run it first so ICP, offers, pricing, verified proof points, and Voice-of-Customer (VoC) objections exist before qualifying keywords.
2. Read all existing competitor dossiers in `.agents/competitors/*.md`.
   - Source order: (1) owner-named competitors from sales calls and lost deals (for `b2b-saas` and `professional-services`, ask once if `.agents/product-marketing.md` has none), (2) `competitors_domain` overlap from `audithelm_dataforseo`, (3) SERP overlap from Step 6.
   - Flag missing competitors or dossiers **`>90` days old** (`STALE (>90d)`); `comparison` / `alternatives` pages require `<90d` dossiers (`competitor-profiling` + live web search).
3. Read existing `STRATEGY.md` (and `STRATEGY.draft.md` if resuming an interrupted run) so prior `Decision Log` entries and completed checkpoints are preserved; resume from the last written section.
4. **Playbook first:** After Steps 1.0–1.3, read **only** the matching `## <playbook>` section of `.agents/growth-templates/PLAYBOOKS.md` (`b2b-saas` -> `b2b-saas`; `local-service` -> `local-service`; `ecommerce` -> `ecommerce`; `professional-services` -> `professional-services`; `publisher` -> `publisher`; `other` -> `generic`, and tell the owner no type-specific evidence exists yet). Steps 3–7 follow its **Order of work**, **Tier 1 pages**, **Keyword rules**, and **Off-site levers**.
5. **Worksheets:** Load the account register, crawler decision record, brand facts sheet, and schema matrix sections of `.agents/growth-templates/WORKSHEETS.template.md`. Fill each in `.palsync/growth-worksheets/<sheet-slug>.md` (copy only that section on first fill).

---

## Step 2: Pull Telemetry (AuditHelm & AI Crawler Access)

Gather available ground-truth telemetry from AuditHelm MCP tools (the Bulk data rule and the `no data` rule apply):

1. **Search performance:** `audithelm_striking_distance` with wide bounds `{"minImpressions":0,"minPos":0,"maxPos":100}` (defaults hide low-traffic data). Save each pull to `.palsync/growth-data/gsc-<period.end>.json` for flip history. Note: it stores **at most 25 top queries, 25 top pages, and 100 query/page pairs per period; not a full list**. Record the exact row counts in `STRATEGY.md`. Never compare GSC across late 2025 (`&num=100` drop). `audithelm_triage` gives totals + top 10.
2. **Site inventory & internal links:** `audithelm_crawl_pages` (all crawl rows) and `audithelm_page_facts` (max 200 rows; use link data to detect internal-link gaps and orphan Tier 1/2 pages -> `STRATEGY.md` section 5).
3. **Monthly DataForSEO (`audithelm_dataforseo`):** the snapshot now carries `backlinks` totals, `pageSpeed[]`, plus `referringDomains[]`, `competitors[]`, `serpObservations[]`, and `maps[]` (the current writer stores only referring domains and maps ranks, so competitor and SERP rows read empty on new snapshots). Record `no data` for any field the response lacks; never estimate it. For live backlink rows use the paid `audithelm_backlinks` (`mode` `live`/`new`/`lost`; before any `refresh: true` call, show the owner the cost estimate — about $0.024 per call plus $0.000036 per row, plus a 50% buffer — and write the real cost in the `Decision Log`). Search Console windows, device/country/search-appearance samples, and the brand split come from `audithelm_search_console` (`window` `latest`/`prior`/`yoy`/`all`); daily rows from `audithelm_gsc_daily`; sitemaps and page inspections from `audithelm_index_status`; AI visibility runs from `audithelm_ai_visibility`. Record `no data` when a window, run, or list is empty or `null`; never estimate it.
   - Core Web Vitals baseline: `pageSpeed[]` field data (`fieldState === "complete"`; LCP/INP/CLS with ratings and `fieldScope`) -> `STRATEGY.md` technical baseline. Lab scores are not a CWV result.
   - `competitors_domain` overlap -> Step 3 / section 3.
   - Backlinks & referring domains (client vs top competitors) -> `Off-Site & AI Visibility` + per-cluster winnability note in `Cluster Summary`.
   - Tracked AI Overview citations & LLM mentions -> `Off-Site & AI Visibility` with snapshot date and `"citations drift; compare over time"`.
   - Maps pack & GBP info/reviews -> **only for `local-service`**. Mine GBP review phrases into `### Customer Language` (exact quotes, source, date); for other types, record owner-supplied quotes / sales-call notes (or `no data`).
4. **AI crawler access:** Check `robots.txt` (via `pal_fetch` or the crawl) for blocks on AI crawlers and record the result in `Off-Site & AI Visibility`.
5. **North Star baseline:** Read the site GSC total from `audithelm_triage` -> `searchConsole.clicks` and its `periodStart`..`periodEnd`. Never sum the capped `audithelm_striking_distance` rows to make a site total; note the 25/25/100 row caps. Ask the owner **once** for search-lead counts for those exact period dates and, when it is missing, for the pre-publish baseline period: leads whose "How did you hear about us?" answer is a search source (Google, search, AI assistant). Write one row to `STRATEGY.md -> ## North Star` with period, GSC clicks, search leads, conversion rate (`search leads ÷ GSC clicks`), source, and date, and set or keep the `Target:` line. When `searchConsole` has no click total, write `no data` for clicks. When the owner gives no count, write `no data: conversions (owner did not report search leads)`. When clicks are 0, write `no data` for the conversion rate (undefined). Never estimate. When the first-party analytics source is configured, it replaces the owner count.

---

## Step 3: Keyword Discovery & Validation

Find the best keywords for the site: real demand in the target market, high business relevance, and a SERP the site can win. Run this step at setup (through `growth-init`) and on every sprint refresh. The limits and costs below come from the `pal-growth` AuditHelm contract (`specs/AUDITHELM_CONTRACT.md` in the `pal-growth` repo).

**Source rule:** Candidate keywords come only from real sources: `audithelm_keyword_ideas` rows, GSC rows, `product-marketing.md` (services × service areas for `local-service`, or products, use cases, integrations, and competitors otherwise), live Google autocomplete / People Also Ask via live web search, competitor dossier pages, and owner input. Never invent a keyword "because it sounds likely". Volume comes only from `audithelm_keyword_ideas` or `audithelm_keyword_metrics` rows; KD only from `audithelm_keyword_metrics`. Write a `null` volume as `no data`, never 0.

**Location rule:** Take the location from `market` in `.palsync/growth-profile.json`. `local-service` keeps the most specific level the tool supports (city needs its state, e.g. `"Provo,Utah,United States"`; else the state; never default to national data for a local business). Every other `businessType` uses `market.value` at country level (or the main country for `global`). Note: `competitor_ranked` and `gap` (Labs) modes and KD are country-level only.

**Keyword store and cost rules:** Before any paid call, read `.agents/growth-templates/STRATEGY.template.md` -> `Keyword Discovery Reference` and `SEO Targeting Reference`. Save every paid result to `.palsync/growth-keywords.json` first (with `targetUrl` and `role`: `primary` / `secondary` / `subtopic`), never buy a result twice, and show expected cost **per call** (from recent store calls + 50% buffer; write real cost in `Decision Log`). Caps: 12 `audithelm_keyword_ideas` calls on a first run, 4 on a sprint refresh, and at most 200 keywords in one `audithelm_keyword_metrics` short list (`3-5` keywords per call; on failure, try each keyword alone once and mark failures `status: blocked` with error text in the store; never retry in the same run), unless the owner approves more. On `spend_cap_client` or `spend_cap_workspace`, stop paid calls and mark the rest `unvalidated`.

Sub-steps:

1. **Seeds.** Collect seeds from: GSC (`audithelm_striking_distance` with wide bounds `{"minImpressions":0,"minPos":0,"maxPos":100}`), services × service areas from `product-marketing.md` (only when `businessType` is `local-service`; other types seed from products, use cases, integrations, and competitor names in `product-marketing.md`), competitor dossier page titles/H1s, and owner-named terms.
2. **Expand with AuditHelm.** Call `audithelm_keyword_ideas` in this order:
   1. `seeds` mode with the collected seeds (max 20 seeds per call).
   2. `site` mode for the client domain (if `site` returns `unknown_action`, record it and use `seeds` mode with the site's top pages and services; do not stop).
   3. `competitor_ranked` and `gap` modes for the top 3 competitors from `.agents/competitors/` ordered by the competitor source order (sales calls/lost deals, then `competitors_domain`, then Step 6 SERP overlap).
   Keep `source`, `rankPosition`, and `rankUrl` (and `competitor`) on each row. Save raw idea/metric outputs to `.palsync/growth-data/<YYYY-MM-DD>/<tool>.json` and filter via `jq` or a short script before merging into `.palsync/growth-keywords.json`.
3. **Supplement.** For each core seed, use live web search to collect Google autocomplete suggestions and People Also Ask questions for the target `market`. Record the source and date.
4. **Clean.** Lowercase and dedupe. Drop brand terms of rivals unless a comparison/alternatives page is planned. Group into clusters: one cluster = one search intent = one target URL. Separate **subtopics** (close variants, synonyms, questions) from primary/secondary targets per `## SEO Targeting Reference`.
5. **Score & Winnability.** Build the short list: clusters with volume, or `BOFU`/high-relevance clusters with `no data`. Call `audithelm_keyword_metrics` (`3-5` keywords per call) for KD and missing volume (reuse stored rows `<90d`). Rank clusters by: (1) Business Relevance (Step 5 rubric), (2) buying stage (`BOFU` > `MOFU` > `TOFU`), (3) `PLAYBOOKS.md` priority of the page type, then (4) volume, KD, and winnability. A `BOFU` cluster with low or `no data` volume can be a target; say so in `Cluster Summary -> Action`. Score `Winnability: 1-5` per cluster using referring domains (`audithelm_dataforseo`), default KD bands (`0-20` first, `20-40` second, `>40` only with a weak result page for weak sites), and Step 6 weak-SERP signals. Explain the top 10 in one line each.
6. **Qualify.** Score Business Relevance 0–100 using the 4-part Step 5 rubric (record all 4 part scores + total). Below 60 → `do-not-chase` in `Do-Not-Chase`.
7. **Map (`## Keyword Map`).** Map each cluster to one existing URL (`audithelm_crawl_pages`) or the new-page backlog, assigning **1 primary keyword** and at most **1 secondary keyword** (same intent and parent topic; default 3+ shared top-10 results) per indexable page (`role` + `targetUrl` in the store). One keyword targets one page only; broad/hard terms go to hubs/home, specific/easier terms get their own pages. Flag two URLs on the same keyword/cluster as cannibalization (Step 7).
8. **Write (Checkpoint):** Write `## Keyword Universe`, `### Cluster Summary`, `## Keyword Map`, and `### Unvalidated Candidates` to `STRATEGY.draft.md`. Ideas without metrics or SERP validation go to `### Unvalidated Candidates`.

**Sparse-data branch:** If GSC has fewer than 20 rows, say so in `STRATEGY.md`. Base the tiers on the seeded clusters and SERP checks, not on GSC.

**Sprint refresh and tool-missing branches:** On a re-run, or when `audithelm_keyword_ideas` or `audithelm_keyword_metrics` is missing or errors, follow `Keyword Discovery Reference` in `STRATEGY.template.md`. Never make paid calls for `do-not-chase` rows.

---

## Step 4: Map Site Templates & 80/20 Tiers

Group crawled URLs (`audithelm_crawl_pages`) by PalBuilder template/archetype and assign 80/20 tiers using **`PLAYBOOKS.md -> <playbook> -> Tier 1 pages` and `Page types and blueprints`**:

- **Tier 1 (Max 5–10 Money Pages):** Core commercial and conversion pages per the playbook (`b2b-saas`: product, pricing, and the 5 BOFU types — comparisons, alternatives, integrations, use-case, pricing-adjacent; `local-service`: dedicated service and service-area pages; `ecommerce`: category/listing pages, then product pages, then buying guides; `professional-services`: practice/service and office/location pages plus partner bios; `publisher`: articles, topic/section hubs, and the subscription landing page; `other`: pages tied directly to `primaryConversion`). Full SEO + Copy + `/impeccable layout` + steering + `polish`.
- **Tier 2 (Supporting Pages):** Secondary commercial, workflow, or supporting pages per the playbook. SEO + Copy + `/impeccable normalize` + `polish`.
- **Tier 3 (Long-Tail & Guides/Blog):** Informational and AEO pages (`guide-aeo`). Template-level fixes only via an APPROVED `tech-seo`/`template-update` proposal run by `growth-execute` (its Pass A invokes `seo-autofix`); never a standalone `seo-autofix` run.

Record the breakdown in `STRATEGY.draft.md` -> `## 1. Site Template Map & 80/20 Tiers` (Step 4 checkpoint).

---

## Step 5: Qualify Queries & Keywords (Rubric + Anti-Noise Filter)

Score every meaningful query from `audithelm_striking_distance` and every keyword cluster against `.agents/product-marketing.md` using this **4-part Business Relevance rubric (0–100, cutoff >= 60)** and record all 4 part scores (`ICP/Offer/Stage/Intent = total`):
- **ICP fit (`0–30`)** + **offer match (`0–30`)** + **buying stage (`0–25`: `BOFU` 25, `MOFU` 15, `TOFU` 5)** + **commercial intent words (`0–15`)**.
- **Money / Target (`>= 60/100`)** & **Support (`>= 60/100`)**: Eligible for Tier 1–3 targeting.
- **Do-Not-Chase (`< 60/100`):** Off-ICP, zero-intent, DIY/freebie, or irrelevant queries. **HARD RULE:** Any query `< 60/100` **MUST** go in `STRATEGY.md -> Do-Not-Chase` regardless of impressions, clicks, or position, and downstream `seo-*` / `growth-propose` must hard-filter it out.
- **Profile-change requalify:** Call the read-only `growth_profile_stamp` tool (CLI fallback: `pal-growth proposals stamp --json`); never compare the stamps by eye. When it returns `match: false` (the `confirmedAt` in `.palsync/growth-profile.json` is newer than `STRATEGY.md -> Profile confirmedAt`, or a stamp is missing), re-score the 4-part Business Relevance for **ALL** clusters, including `do-not-chase` rows. Rescoring is free: never make paid calls for `do-not-chase` rows. Move rows across the 60/100 line in both directions. If `businessType` changed, use the new `PLAYBOOKS.md` section. Log each moved row in `Decision Log`.
- **Checkpoint:** Write `## 2. Do-Not-Chase` (and update `Relevance` scores) to `STRATEGY.draft.md`.

---

## Step 6: Live SERP & Competitor Gap Discovery (live web search)

Use live web search to inspect live top-10 Google results for:

1. **Shortlisted and high-relevance target candidates (`>= 60/100`)** surfaced from Steps 2, 3, and 5 or product-marketing gaps (re-check intent every 90 days in the sprint refresh).
2. **Comparison/alternatives clusters:** `[Competitor] alternative`, `[Us] vs [Competitor]`, and `[A] vs [B]` for competitors in `.agents/competitors/*.md` and `competitors_domain` (and record any new SERP-overlap competitors as source #3).

Classify **search intent** from the live top 10 per `STRATEGY.template.md -> ## SEO Targeting Reference`: record the **3 C's** (content type, format, angle) and label intent (`informational`, `commercial`, `transactional`, `navigational`, `local`, or `mixed` with the two types when fewer than 6/10 share one type). Map via the intent-to-page rubric to `BLUEPRINTS.md` (`landing-service`, `comparison`, `alternatives`, `integration`, `use-case`, `pricing`, `guide-aeo`). Move any keyword whose SERP does not match a page type the site can make to `Do-Not-Chase` with reason `intent mismatch`. Check **weak-SERP / winnability signals** (forums/Q&A or user posts, `2+` years old content, intent mismatches, few titles with the keyword, small/unknown sites) to finalize `Winnability: 1-5`, mark `Winnable` or `Quick Win`, and record the **exact live web search SERP URL**.

**Checkpoint:** Write `## 3. Competitor Landscape & Exploitable Gaps`, `## 6. New Page Backlog`, and `## 8. Off-Site & AI Visibility` to `STRATEGY.draft.md` (and update `## Keyword Map` / `### Cluster Summary` intent and winnability).

---

## Step 7: Cannibalization & Hub / Internal Linking Fixes

Follow `STRATEGY.template.md -> ## SEO Targeting Reference`:

1. **Assign 1 target per URL:** Assign **exactly one** primary keyword cluster (`>= 60/100` relevance, not in `Do-Not-Chase`) and its primary/secondary keywords (`## Keyword Map`) to each prioritized URL or template in `STRATEGY.md -> ## 4. Priority Existing Pages & Templates`.
2. **Detect & confirm cannibalization:** Check (a) `## Keyword Map` keyword duplicates, (b) non-brand GSC queries (`{"minImpressions":0,"minPos":0,"maxPos":100}`, max 100 pairs) where 2+ URLs each hold `>10%` of impressions (default), and (c) top-URL flips across saved `.palsync/growth-data/gsc-<period.end>.json` snapshots (`flip: not enough history` if `<2` snapshots). Check declared canonicals via `audithelm_crawl_pages` or a live fetch (low clicks alone is not proof). Confirm harmful (same intent + flip or wrong page ranks) vs harmless (`not cannibalization: <reason>`, do nothing).
3. **Choose ordered fix & hub plan:** Pick one fix per confirmed conflict in order (`Merge + 301 redirect` -> `Differentiate` -> `Canonical tag` -> `noindex`), updating keyword anchor links to the winner while preserving keyword mentions on the losing page. Record conflicts and `audithelm_page_facts` link gaps / orphan Tier 1/2 pages in `## 5. Cannibalization & Internal Linking Fixes`, and write `## Hubs` (reciprocal hub <-> spoke links, Tier 1/2 `<=2` clicks from home, varied link text) as the Step 7 checkpoint.

---

## Step 8: Output Contract (`STRATEGY.md`)

1. Do item 2 (flag stale proposals) before the rename, so an interrupted run never leaves an outdated approval that can run. Then finalize `STRATEGY.draft.md` (add header metadata and `## 7. Decision Log`, verify all 8 sections/tables against `.agents/growth-templates/STRATEGY.template.md`), then rename `STRATEGY.draft.md` to `STRATEGY.md`:
   - Header (`Last Updated`, `Marketing Revision` (the git hash from item 2, or `no git`), `Profile confirmedAt` from `.palsync/growth-profile.json`, `Business Type`, `Primary Conversion Goal`, `Telemetry Sources`, `GSC Row Counts`)
   - `## North Star` (baseline table and target line, filled in Step 2)
   - `1. Site Template Map & 80/20 Tiers` + `Keyword Universe` (with `Stage` and 4-part `Relevance`) + `Cluster Summary` (with `Winnability: 1-5` and BOFU low/`no data` `Action` notes) + `## Keyword Map`
   - `2. Do-Not-Chase`
   - `3. Competitor Landscape & Exploitable Gaps` + `### Customer Language`
   - `4. Priority Existing Pages & Templates`
   - `5. Cannibalization & Internal Linking Fixes` (including `audithelm_page_facts` link gaps & orphan Tier 1/2 pages) + `## Hubs`
   - `6. New Page Backlog` + `### Unvalidated Candidates`
   - `7. Decision Log`
   - `8. Off-Site & AI Visibility` (referring domains, AI mentions/citations with snapshot date + `"citations drift; compare over time"`, AI crawler access, playbook owner-action levers)
2. **Flag stale proposals:** Following `PROPOSAL.template.md -> Proposal Hygiene Reference`, if this run changed a cluster tier, moved a cluster to `Do-Not-Chase`, changed a keyword target URL, or saw that the `.agents/product-marketing.md` revision (`git log -1 --format=%H -- .agents/product-marketing.md`) differs from the prior `STRATEGY.md -> Marketing Revision`, scan open `DRAFT` and `APPROVED` proposals in `proposals/*.md` touched by the change and add `- **Stale:** <YYYY-MM-DD> <plain reason>` (plain language) to each affected proposal.
3. **Checklist:** In `.palsync/growth-checklist.md`, set a Stage 0 or Stage 3 item to `done` only when this run has evidence for its playbook "Done when" test (a tool result, a file path, or an owner answer). Write the evidence and the date. Owner-only items (accounts, sign-off) stay `open` until the owner confirms. Never tick an item from inspection alone. A row whose ID is in `## Retired items` of `.agents/growth-templates/CHECKLIST.template.md` is set to `N/A` with Evidence `retired, see <ID>`; its replacement ID (`Replaced by`, or nothing when `-`) is ticked only when its own Done-when evidence and stage ownership are met.
4. Summarize tiers, top clusters (paid calls, skipped calls, cost), `Do-Not-Chase` traps, stale/missing dossiers, any proposals flagged `Stale:`, off-site/AI gaps, and top targets so the user can proceed to `growth-propose`.
5. **Due reminder (read-only):** Call the read-only `growth_measure_due` tool (CLI fallback: `pal-growth proposals due --json`) and relay its `due` ids: a proposal is due when it is `PUBLISHED` or `OWNER_DONE` and today is at least `Published:` plus `Measure After`; a valid `## Measurement` `Next Check:` overrides that date rule, so the proposal is due only on/after its `Next Check:` (and becomes due at `Next Check:` even before the date rule). Reply `N proposals due for measurement: <ids>. Run /growth-measure.` (or `0 proposals due for measurement.`). Relay any tool `warnings` as written. Never measure or change a proposal.
