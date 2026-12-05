---
name: seo-direction
description: Strategic SEO, keyword discovery and validation (AuditHelm keyword ideas + metrics), query qualification, competitor gap discovery, and multi-page tiering using AuditHelm (GSC + AI visibility + crawl) and web-research-mcp. Run BEFORE growth-propose, seo-striking, or cro. Writes or updates STRATEGY.md.
---

# `seo-direction` — Strategic SEO & Growth Direction

Establish the site-wide SEO and growth strategy in `STRATEGY.md` before running `growth-propose`, `seo-striking`, or `cro`.

## Hard Rules

- **Write target:** Only write or update `STRATEGY.md` / `STRATEGY.draft.md` (using `.agents/growth-templates/STRATEGY.template.md`), `.palsync/growth-keywords.json` (Step 3), and raw telemetry under `.palsync/growth-data/`. Never edit site code (`pages/`, `fragments/`, `styles/`, `workflows/`, `pal.json`, `sitemap.xml`).
- **Context boundaries:** Keep brand tokens in `PRODUCT.md`/`DESIGN.md`, ICP/offers/pricing/proof in `.agents/product-marketing.md`, dated rival dossiers in `.agents/competitors/<slug>.md`, and strategic tiering/gaps in `STRATEGY.md`.
- **Shared rules:** AuditHelm limits: see `.agents/growth-templates/STRATEGY.template.md` (AuditHelm Telemetry Limits). Analytics rule and profile rule: see the `pal-growth` block in `CLAUDE.md`. When any AuditHelm source returns nothing, write `no data` and the tool name in `STRATEGY.md`.
- **Bulk data rule:** Save raw AuditHelm tool output to `.palsync/growth-data/<YYYY-MM-DD>/<tool>.json` (CLI fallback: `palsync audithelm <command> --json > .palsync/growth-data/<YYYY-MM-DD>/<tool>.json`). Read only summaries (counts, top rows, filtered rows via `jq` or a short script); never paste a full crawl or full idea set into the reply. `.palsync/growth-data/` is companion state (never under `.palsync/cache/`); tell the owner it can be git-ignored.
- **Checkpoints:** After each of Steps 3–7, write that step's section immediately to `STRATEGY.draft.md` (or update `STRATEGY.md` in place), then rename `STRATEGY.draft.md` to `STRATEGY.md` at Step 8. On a re-run in the same session or after a context reset, resume from the last written section.
- **Safe CLI rule:** Never run `palsync` sync/server CLI subcommands (`push`, `pull`, `status`, `validate`, `test`, or `pkill`/`kill` on `palsync`) from bash. Use `pal_*` MCP tools for any sync, and offline helpers (`palsync audithelm ...`, `palsync seo ...`) only when needed.

---

## Step 1: Prerequisites (Read Context First)

0. **Business profile gate:** Follow the profile rule in the `pal-growth` block in `CLAUDE.md`. If `.palsync/growth-profile.json` is missing, ask one grouped question (`businessType`: `b2b-saas` | `local-service` | `ecommerce` | `professional-services` | `publisher` | `other`; `salesMotion`: `sales-led` | `product-led` | `hybrid` | `call-or-visit` | `checkout`; `primaryConversion`: `book-demo` | `start-trial` | `sign-up` | `request-quote` | `call` | `purchase` | `subscribe` | `other`; `market`: `{level: global|country|state|city, value}`; optional `dealSize`) and write `.palsync/growth-profile.json` (`version: 1`, `confirmedAt: YYYY-MM-DD`; tell the owner to commit it; never write it into `.agents/product-marketing.md` or `.palsync/cache/`). **HARD STOP** only if the owner does not answer.
1. Read `.agents/product-marketing.md`.
   - **HARD STOP if missing:** Stop immediately. Say that `.agents/product-marketing.md` is missing and that the `product-marketing` skill makes it (or `growth-init` on a first setup). Run it first so ICP, offers, pricing, verified proof points, and Voice-of-Customer (VoC) objections exist before qualifying keywords.
2. Read all existing competitor dossiers in `.agents/competitors/*.md`.
   - Source order: (1) owner-named competitors from sales calls and lost deals (for `b2b-saas` and `professional-services`, ask once if `.agents/product-marketing.md` has none), (2) `competitors_domain` overlap from `audithelm_dataforseo`, (3) SERP overlap from Step 6.
   - Flag missing competitors or dossiers **`>90` days old** (`STALE (>90d)`); `comparison` / `alternatives` pages require `<90d` dossiers (`competitor-profiling` + `web-research-mcp`).
3. Read existing `STRATEGY.md` (and `STRATEGY.draft.md` if resuming an interrupted run) so prior `Decision Log` entries and completed checkpoints are preserved; resume from the last written section.
4. **Playbook first:** After Steps 1.0–1.3, read **only** the matching `## <playbook>` section of `.agents/growth-templates/PLAYBOOKS.md` (`b2b-saas` -> `b2b-saas`; `local-service` -> `local-service`; `ecommerce` -> `ecommerce`; `professional-services` -> `professional-services`; `publisher` -> `publisher`; `other` -> `generic`, and tell the owner no type-specific evidence exists yet). Steps 3–7 follow its **Order of work**, **Tier 1 pages**, **Keyword rules**, and **Off-site levers**.

---

## Step 2: Pull Telemetry (AuditHelm & AI Crawler Access)

Gather available ground-truth telemetry from AuditHelm MCP tools and save each raw JSON response to `.palsync/growth-data/<YYYY-MM-DD>/<tool>.json` (CLI fallback: `palsync audithelm <command> --json > .palsync/growth-data/<YYYY-MM-DD>/<tool>.json`). Inspect only counts, top rows, and filtered rows with `jq` or a short script. When any source returns nothing, write `no data` and the tool name in `STRATEGY.md`:

1. **Search performance:** `audithelm_striking_distance` with wide bounds `{"minImpressions":0,"minPos":0,"maxPos":100}` (defaults hide low-traffic data). Note: it stores **at most 25 top queries, 25 top pages, and 100 query/page pairs per period; not a full list**. Record the exact row counts in `STRATEGY.md`. Never compare GSC across late 2025 (`&num=100` drop). `audithelm_triage` gives totals + top 10.
2. **Site inventory & internal links:** `audithelm_crawl_pages` (all crawl rows) and `audithelm_page_facts` (max 200 rows; use link data to detect internal-link gaps and orphan Tier 1/2 pages -> `STRATEGY.md` section 5).
3. **Monthly DataForSEO (`audithelm_dataforseo`):**
   - `competitors_domain` overlap -> Step 3 / section 3.
   - Backlinks & referring domains (client vs top competitors) -> `Off-Site & AI Visibility` + per-cluster winnability note in `Cluster Summary`.
   - Tracked AI Overview citations & LLM mentions -> `Off-Site & AI Visibility` with snapshot date and `"citations drift; compare over time"`.
   - Maps pack & GBP info/reviews -> **only for `local-service`**. Mine GBP review phrases into `### Customer Language` (exact quotes, source, date); for other types, record owner-supplied quotes / sales-call notes (or `no data`).
4. **AI crawler access:** Check `robots.txt` (via `pal_fetch` or the crawl) for blocks on AI crawlers and record the result in `Off-Site & AI Visibility`.

---

## Step 3: Keyword Discovery & Validation

Find the best keywords for the site: real demand in the target market, high business relevance, and a SERP the site can win. Run this step at setup (through `growth-init`) and on every sprint refresh. The limits and costs below come from the `pal-growth` AuditHelm contract (`specs/AUDITHELM_CONTRACT.md` in the `pal-growth` repo).

**Source rule:** Candidate keywords come only from real sources: `audithelm_keyword_ideas` rows, GSC rows, `product-marketing.md` (services × service areas for `local-service`, or products, use cases, integrations, and competitors otherwise), live Google autocomplete / People Also Ask via `web-research-mcp`, competitor dossier pages, and owner input. Never invent a keyword "because it sounds likely". Volume comes only from `audithelm_keyword_ideas` or `audithelm_keyword_metrics` rows; KD only from `audithelm_keyword_metrics`. Write a `null` volume as `no data`, never 0.

**Location rule:** Take the location from `market` in `.palsync/growth-profile.json`. `local-service` keeps the most specific level the tool supports (city needs its state, e.g. `"Provo,Utah,United States"`; else the state; never default to national data for a local business). Every other `businessType` uses `market.value` at country level (or the main country for `global`). Note: `competitor_ranked` and `gap` (Labs) modes and KD are country-level only.

**Keyword store (`.palsync/growth-keywords.json`):** Save every paid result to this file before you use it, so no result is bought twice. Format:

```json
{"version":1,"clientId":"..","location":"..",
 "calls":[{"tool":"..","mode":"..","input":"..","location":"..","date":"YYYY-MM-DD","cost":0,"rowCount":0}],
 "rows":[{"keyword":"..","source":"..","searchVolume":null,"keywordDifficulty":null,"cpc":null,"competition":null,"location":"..","rankPosition":null,"rankUrl":null,"competitor":null,"fetchedAt":".."}]}
```

- Merge rows by `keyword` + `location`; keep the newest values.
- The file is companion state. Never put it under `.palsync/cache/` (palsync ignores and may delete that folder). Tell the owner to commit it.

**Cost rule (read the keyword store before any paid call):**
- Skip an `audithelm_keyword_ideas` call when the same `mode` + `input` + `location` is in `calls` and is younger than 90 days.
- Skip an `audithelm_keyword_metrics` lookup for a keyword whose stored row is younger than 90 days.
- Only the owner can force a refresh (`refresh: true`).
- At most 12 `audithelm_keyword_ideas` calls on a first run, and 4 on a sprint refresh, unless the owner approves more. Before the calls, show the expected cost ($0.09 per `seeds`/`site` call; $0.012 + $0.00012 × `limit` per `competitor_ranked`/`gap` call; metrics $0.09 if any volume miss + $0.012 + $0.00012 × KD keywords).
- Call `audithelm_keyword_metrics` only for the short list (at most 200 keywords), batched to the max per call. Skip rows fetched inside the AuditHelm cache TTL (30 days; cache hits cost $0).
- **Spend cap:** If a call returns `spend_cap_client` or `spend_cap_workspace`, stop the paid calls, mark the remaining keywords `unvalidated`, and log it in `Decision Log`.

Sub-steps:

1. **Seeds.** Collect seeds from: GSC (`audithelm_striking_distance` with wide bounds `{"minImpressions":0,"minPos":0,"maxPos":100}`), services × service areas from `product-marketing.md` (only when `businessType` is `local-service`; other types seed from products, use cases, integrations, and competitor names in `product-marketing.md`), competitor dossier page titles/H1s, and owner-named terms.
2. **Expand with AuditHelm.** Call `audithelm_keyword_ideas` in this order:
   1. `seeds` mode with the collected seeds (max 20 seeds per call).
   2. `site` mode for the client domain.
   3. `competitor_ranked` and `gap` modes for the top 3 competitors from `.agents/competitors/` ordered by the competitor source order (sales calls/lost deals, then `competitors_domain`, then Step 6 SERP overlap).
   Keep `source`, `rankPosition`, and `rankUrl` (and `competitor`) on each row. Save raw idea/metric outputs to `.palsync/growth-data/<YYYY-MM-DD>/<tool>.json` and filter via `jq` or a short script before merging into `.palsync/growth-keywords.json`.
3. **Supplement.** For each core seed, use `web-research-mcp` to collect Google autocomplete suggestions and People Also Ask questions for the target `market`. Record the source and date.
4. **Clean.** Lowercase and dedupe. Drop brand terms of rivals unless a comparison/alternatives page is planned. Group into clusters: one cluster = one search intent = one target URL.
5. **Score.** Build the short list: clusters with volume, or `BOFU`/high-relevance clusters with `no data`. Call `audithelm_keyword_metrics` on it for KD and missing volume (reuse stored rows `<90d`). Rank clusters by: (1) Business Relevance (Step 5 rubric), (2) buying stage (`BOFU` > `MOFU` > `TOFU`), (3) `PLAYBOOKS.md` priority of the page type, then (4) volume and KD (plus current position and competitor gap). A `BOFU` cluster with low or `no data` volume can be a target; say so in `Cluster Summary -> Action`. Add a referring-domain / SERP winnability note per cluster. Explain the top 10 in one line each.
6. **Qualify.** Score Business Relevance 0–100 using the 4-part Step 5 rubric (record all 4 part scores + total). Below 60 → `do-not-chase` in `Do-Not-Chase`.
7. **Map.** Map each cluster to an existing URL (from `audithelm_crawl_pages`) or to the new-page backlog. Flag two URLs on one cluster as cannibalization (resolve in Step 7).
8. **Write (Checkpoint):** Write `## Keyword Universe`, `### Cluster Summary`, and `### Unvalidated Candidates` to `STRATEGY.draft.md`. Ideas without metrics or SERP validation go to `### Unvalidated Candidates`.

**Sparse-data branch:** If GSC has fewer than 20 rows, say so in `STRATEGY.md`. Base the tiers on the seeded clusters and SERP checks, not on GSC.

**Sprint refresh rule:** On a re-run, start from `.palsync/growth-keywords.json`. Make paid calls only for:
- (a) new seeds, new competitors, or new owner terms;
- (b) `audithelm_keyword_ideas` calls older than 90 days;
- (c) `target`/`mapped` rows older than 90 days.

Never make paid calls for `do-not-chase` rows. Report the calls skipped and the money saved, and log changes in `Decision Log`.

**Tool-missing branch:**
- If `audithelm_keyword_ideas` is not available or errors, build candidates from the other sources and state the coverage gap in `STRATEGY.md`.
- If `audithelm_keyword_metrics` is not available or errors, continue with `Volume`/`KD` = `no data`, set those rows to `unvalidated`, and tell the user.

---

## Step 4: Map Site Templates & 80/20 Tiers

Group crawled URLs (`audithelm_crawl_pages`) by PalBuilder template/archetype and assign 80/20 tiers using **`PLAYBOOKS.md -> <playbook> -> Tier 1 pages` and `Page types and blueprints`**:

- **Tier 1 (Max 5–10 Money Pages):** Core commercial and conversion pages per the playbook (`b2b-saas`: product, pricing, and the 5 BOFU types — comparisons, alternatives, integrations, use-case, pricing-adjacent; `local-service`: dedicated service and service-area pages; `ecommerce`: category/listing pages, then product pages, then buying guides; `professional-services`: practice/service and office/location pages plus partner bios; `publisher`: articles, topic/section hubs, and the subscription landing page; `other`: pages tied directly to `primaryConversion`). Full SEO + Copy + `/impeccable layout` + steering + `polish`.
- **Tier 2 (Supporting Pages):** Secondary commercial, workflow, or supporting pages per the playbook. SEO + Copy + `/impeccable normalize` + `polish`.
- **Tier 3 (Long-Tail & Guides/Blog):** Informational and AEO pages (`guide-aeo`). Template-level fixes + `seo-autofix`.

Record the breakdown in `STRATEGY.draft.md` -> `## 1. Site Template Map & 80/20 Tiers` (Step 4 checkpoint).

---

## Step 5: Qualify Queries & Keywords (Rubric + Anti-Noise Filter)

Score every meaningful query from `audithelm_striking_distance` and every keyword cluster against `.agents/product-marketing.md` using this **4-part Business Relevance rubric (0–100, cutoff >= 60)** and record all 4 part scores (`ICP/Offer/Stage/Intent = total`):
- **ICP fit (`0–30`)** + **offer match (`0–30`)** + **buying stage (`0–25`: `BOFU` 25, `MOFU` 15, `TOFU` 5)** + **commercial intent words (`0–15`)**.
- **Money / Target (`>= 60/100`)** & **Support (`>= 60/100`)**: Eligible for Tier 1–3 targeting.
- **Do-Not-Chase (`< 60/100`):** Off-ICP, zero-intent, DIY/freebie, or irrelevant queries. **HARD RULE:** Any query `< 60/100` **MUST** go in `STRATEGY.md -> Do-Not-Chase` regardless of impressions, clicks, or position, and downstream `seo-*` / `growth-propose` must hard-filter it out.
- **Profile-change requalify:** When the `confirmedAt` in `.palsync/growth-profile.json` is newer than `STRATEGY.md -> Profile confirmedAt`, or the stamp is missing, re-score the 4-part Business Relevance for **ALL** clusters, including `do-not-chase` rows. Rescoring is free: never make paid calls for `do-not-chase` rows. Move rows across the 60/100 line in both directions. If `businessType` changed, use the new `PLAYBOOKS.md` section. Log each moved row in `Decision Log`.
- **Checkpoint:** Write `## 2. Do-Not-Chase` (and update `Relevance` scores) to `STRATEGY.draft.md`.

---

## Step 6: Live SERP & Competitor Gap Discovery (`web-research-mcp`)

Use `web-research-mcp` to inspect live Google SERPs for:

1. **5–15 high-relevance target candidates (`>= 60/100`)** surfaced from Steps 2, 3, and 5 or product-marketing gaps.
2. **Comparison/alternatives clusters:** `[Competitor] alternative`, `[Us] vs [Competitor]`, and `[A] vs [B]` for competitors in `.agents/competitors/*.md` and `competitors_domain` (and record any new SERP-overlap competitors as source #3).

Apply the **Weak-SERP Proxy** (forums/Q&A, thin directories, outdated `>2y` posts, generic aggregators) to mark clusters `Winnable` or `Quick Win`. Record the **exact `web-research-mcp` SERP URL**, Weak-SERP signal, and **Required SERP Format** mapped to `BLUEPRINTS.md` (`landing-service`, `comparison`, `alternatives`, `integration`, `use-case`, `pricing`, `guide-aeo`).

**Checkpoint:** Write `## 3. Competitor Landscape & Exploitable Gaps`, `## 6. New Page Backlog`, and `## 8. Off-Site & AI Visibility` to `STRATEGY.draft.md`.

---

## Step 7: Cannibalization & Internal Linking Fixes

1. Assign **exactly one** primary keyword cluster (`>= 60/100` relevance, not in `Do-Not-Chase`) to each prioritized URL or template in `STRATEGY.md -> ## 4. Priority Existing Pages & Templates`.
2. Record cannibalization conflicts (`consolidate + redirect`, `differentiate intent`, or `canonicalize + re-link`) and **`audithelm_page_facts` internal-link gaps / orphan Tier 1/2 pages** in `STRATEGY.draft.md` -> `## 5. Cannibalization & Internal Linking Fixes` (and `## 4. Priority Existing Pages & Templates`) as the Step 7 checkpoint.

---

## Step 8: Output Contract (`STRATEGY.md`)

1. Finalize `STRATEGY.draft.md` (add header metadata and `## 7. Decision Log`, verify all 8 sections/tables against `.agents/growth-templates/STRATEGY.template.md`), then rename `STRATEGY.draft.md` to `STRATEGY.md`:
   - Header (`Last Updated`, `Profile confirmedAt` from `.palsync/growth-profile.json`, `Business Type`, `Primary Conversion Goal`, `Telemetry Sources`, `GSC Row Counts`)
   - `1. Site Template Map & 80/20 Tiers` + `Keyword Universe` (with `Stage` and 4-part `Relevance`) + `Cluster Summary` (with winnability notes and BOFU low/`no data` `Action` notes)
   - `2. Do-Not-Chase`
   - `3. Competitor Landscape & Exploitable Gaps` + `### Customer Language`
   - `4. Priority Existing Pages & Templates`
   - `5. Cannibalization & Internal Linking Fixes` (including `audithelm_page_facts` link gaps & orphan Tier 1/2 pages)
   - `6. New Page Backlog` + `### Unvalidated Candidates`
   - `7. Decision Log`
   - `8. Off-Site & AI Visibility` (referring domains, AI mentions/citations with snapshot date + `"citations drift; compare over time"`, AI crawler access, playbook owner-action levers)
2. Summarize tiers, top clusters (paid calls, skipped calls, cost), `Do-Not-Chase` traps, stale/missing dossiers, off-site/AI gaps, and top targets so the user can proceed to `growth-propose`.
3. **Due reminder (read-only):** List proposals due for measurement. A proposal is due when it is `PUBLISHED` or `OWNER_DONE` and `today >= Published: + Measure After`, or when its `## Measurement` has `Next Check:` on or before today. Reply `N proposals due for measurement: <ids>. Run /growth-measure.` (or `0 proposals due for measurement.`). Never measure or change a proposal.
