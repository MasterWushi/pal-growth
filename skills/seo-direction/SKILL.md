---
name: seo-direction
description: Strategic SEO, keyword discovery and validation (AuditHelm keyword ideas + metrics), query qualification, competitor gap discovery, and multi-page tiering using AuditHelm (GSC + AI visibility + crawl) and web-research-mcp. Run BEFORE growth-propose, seo-striking, or cro. Writes or updates STRATEGY.md.
---

# `seo-direction` — Strategic SEO & Growth Direction

Establish the site-wide SEO and growth strategy in `STRATEGY.md` before running `growth-propose`, `seo-striking`, or `cro`.

## Hard Rules

- **Write target:** Only write or update `STRATEGY.md` (using `.agents/growth-templates/STRATEGY.template.md`) and the keyword store `.palsync/growth-keywords.json` (Step 3). Never edit site code (`pages/`, `fragments/`, `styles/`, `workflows/`, `pal.json`, `sitemap.xml`).
- **Context boundaries:** Keep brand tokens in `PRODUCT.md`/`DESIGN.md`, ICP/offers/pricing/proof in `.agents/product-marketing.md`, dated rival dossiers in `.agents/competitors/<slug>.md`, and strategic tiering/gaps in `STRATEGY.md`.
- **AuditHelm telemetry limits:** AuditHelm provides GSC (`audithelm_striking_distance` full query list, `audithelm_triage` top 10 + totals), crawl inventory (`audithelm_crawl_pages`, per-URL facts `audithelm_page_facts`), and monthly DataForSEO snapshots (`audithelm_dataforseo`). On-demand search volume and keyword difficulty come from `audithelm_keyword_metrics` (Google Ads volume at state/city level; `null` volume means no or low data, never 0; keyword difficulty is country-level; cached 30 days; per-client monthly spend cap). New keyword ideas with real volume come from `audithelm_keyword_ideas` (`mode`: `seeds`, `site`, `competitor_ranked`, or `gap` = keywords a competitor ranks for and the client does not); shortlist the ideas, then get KD from `audithelm_keyword_metrics`. Never fabricate KD or search volume.
- **Analytics ground truth:** Never add analytics tags or tools. If the site already has an analytics tag (for example GA4), do not use its data; AuditHelm and `web-research-mcp` are the only data sources. Never install or reference `ab-testing` or `conversion-tracking`.
- **Safe CLI rule:** Never run `palsync` sync/server CLI subcommands (`push`, `pull`, `status`, `validate`, `test`, or `pkill`/`kill` on `palsync`) from bash. Use `pal_*` MCP tools for any sync, and offline helpers (`palsync audithelm ...`, `palsync seo ...`) only when needed.

---

## Step 1: Prerequisites (Read Context First)

0. **Business profile rule:** Before any recommendation, read `.palsync/growth-profile.json`. If it is missing, ask the owner once for business type, sales motion, primary conversion, and market, write the file, and continue. The owner can change it at any time; re-read it on each run. Load only the matching section of `.agents/growth-templates/PLAYBOOKS.md`.
   - Ask one grouped question (`businessType`: `b2b-saas` | `local-service` | `ecommerce` | `professional-services` | `publisher` | `other`; `salesMotion`: `sales-led` | `product-led` | `hybrid` | `call-or-visit` | `checkout`; `primaryConversion`: `book-demo` | `start-trial` | `sign-up` | `request-quote` | `call` | `purchase` | `subscribe` | `other`; `market`: `{level: global|country|state|city, value}`; optional `dealSize`) and write `.palsync/growth-profile.json` (`version: 1`, `confirmedAt: YYYY-MM-DD`; tell the owner to commit it; never write it into `.agents/product-marketing.md` or `.palsync/cache/`). **HARD STOP** only if the owner does not answer.
1. Read `.agents/product-marketing.md`.
   - **HARD STOP if missing:** Stop immediately. Say that `.agents/product-marketing.md` is missing and that the `product-marketing` skill makes it (or `growth-init` on a first setup). Run it first so ICP, offers, pricing, verified proof points, and Voice-of-Customer (VoC) objections exist before qualifying keywords.
2. Read all existing competitor dossiers in `.agents/competitors/*.md`.
   - Flag any key competitor missing a dossier or any dossier dated **`>90` days old** (`STALE (>90d)`). Comparison pages cannot be proposed until dossiers are `<90` days old (refresh via `competitor-profiling` + `web-research-mcp`). Name the missing or stale `.agents/competitors/<slug>.md` file and the `competitor-profiling` skill that makes it.
3. Read existing `STRATEGY.md` (if present) so prior `Decision Log` entries and validated strategy decisions are preserved.

---

## Step 2: Pull Telemetry (AuditHelm)

Gather available ground-truth telemetry from AuditHelm MCP tools / snapshots. If an MCP tool is not available, use the offline CLI fallback `palsync audithelm <command> --json` (for example `palsync audithelm striking-distance --min-impressions 0 --min-pos 0 --max-pos 100 --json`):

1. **Search performance:** `audithelm_striking_distance` (clicks, impressions, CTR, average position, landing page URLs). `audithelm_triage` gives only totals and the top 10 queries/pages.
   - **GSC bounds rule:** For a full pull, always call `audithelm_striking_distance` with `{"minImpressions":0,"minPos":0,"maxPos":100}`, then filter. The default bounds (`minImpressions:100`, `minPos:8`, `maxPos:20`) return only striking-distance rows and can return "No Search Console data is stored for this client" when data exists.
   - **Row cap:** There is no `limit` input. AuditHelm stores at most 25 top queries, 25 top pages, and 100 query/page pairs per period; no parameter raises these caps.
2. **Site inventory:** `audithelm_crawl_pages` (all crawl rows of the latest complete audit: URL, status code, final URL, title, meta description, canonical, H1). Use `audithelm_page_facts` for per-URL facts (heading levels, images, links, hreflang; max 200 rows).
3. **AI Visibility & Monthly DataForSEO Snapshots (`audithelm_dataforseo`):**
   - `competitors_domain` overlap signals.
   - Tracked AI Overview citations and LLM mentions.
   - Backlinks, referring domains, Maps pack, and GBP info/reviews (mine GBP reviews for real VoC phrases and objections).
4. **Reminder:** Do not guess or invent `keyword_difficulty`, `search_volume`, or `domain_intersection` metrics; get keyword ideas from `audithelm_keyword_ideas`, KD and volume from `audithelm_keyword_metrics`, and report a `null` volume as "no data". Use `web-research-mcp` in Step 6 for live SERP validation.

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
   3. `competitor_ranked` and `gap` modes for the top 3 competitors from `.agents/competitors/` (rank them by SERP overlap).
   Keep `source`, `rankPosition`, and `rankUrl` (and `competitor`) on each row.
3. **Supplement.** For each core seed, use `web-research-mcp` to collect Google autocomplete suggestions and People Also Ask questions for the target `market`. Record the source and date.
4. **Clean.** Lowercase and dedupe. Drop brand terms of rivals unless a comparison page is planned. Group into clusters: one cluster = one search intent = one target URL.
5. **Score.** Build the short list: clusters with volume, or with high relevance and `no data`. Call `audithelm_keyword_metrics` on it for KD, and for volume on supplement keywords that have none. Reuse rows inside the cache TTL from the keyword store and the existing `STRATEGY.md`. Rank clusters by volume, Business Relevance, KD, current position, and competitor gap. Explain the top 10 in one line each.
6. **Qualify.** Score Business Relevance 0–100 against `product-marketing.md` (same rule as Step 5). Below 60 → status `do-not-chase` and add to `Do-Not-Chase`.
7. **Map.** Map each cluster to an existing URL (from `audithelm_crawl_pages`) or to the new-page backlog. Flag two URLs on one cluster as cannibalization (resolve in Step 7).
8. **Write.** Fill `## Keyword Universe` and `### Cluster Summary` in `STRATEGY.md`. Ideas without metrics or SERP validation go to `### Unvalidated Candidates`.

**Sparse-data branch:** If GSC has fewer than 20 rows, say so in `STRATEGY.md`. Base the tiers on the seeded clusters and SERP checks, not on GSC.

**Sprint refresh rule:** On a re-run, start from `.palsync/growth-keywords.json`. Make paid calls only for:
- (a) new seeds, new competitors, or new owner terms;
- (b) `audithelm_keyword_ideas` calls older than 90 days;
- (c) `target`/`mapped` rows older than 90 days.

Never refresh `do-not-chase` rows. Report the calls skipped and the money saved, and log changes in `Decision Log`.

**Tool-missing branch:**
- If `audithelm_keyword_ideas` is not available or errors, build candidates from the other sources and state the coverage gap in `STRATEGY.md`.
- If `audithelm_keyword_metrics` is not available or errors, continue with `Volume`/`KD` = `no data`, set those rows to `unvalidated`, and tell the user.

---

## Step 4: Map Site Templates & 80/20 Tiers

Group all crawled URLs from `audithelm_crawl_pages` by PalBuilder template/archetype (e.g., `/services/*`, `/compare/*`, `/locations/*`, `/guides/*`, `/blog/*`) and assign 80/20 tiers:

- **Tier 1 (Max 5–10 Money Pages):** Highest revenue and conversion impact (core commercial landing pages, primary `landing-service` pages). Receives full SEO + Copy + `/impeccable layout` + steering + `polish`.
- **Tier 2 (Supporting & Compare Pages):** `[Us] vs [Competitor]`, `[Competitor] alternative`, secondary service, and location pages (`comparison`, secondary `landing-service`). Receives SEO + Copy + `/impeccable normalize` + `polish`.
- **Tier 3 (Long-Tail & Guides/Blog):** Informational and AEO pages (`guide-aeo`). Inherits template-level fixes + `seo-autofix`.

Record the template breakdown in `STRATEGY.md` -> `## 1. Site Template Map & 80/20 Tiers`.

---

## Step 5: Qualify Existing GSC Queries (Anti-Noise Filter)

Score every meaningful query from AuditHelm `audithelm_striking_distance` for **Business Relevance (`0–100`)** against `.agents/product-marketing.md` (ICP fit, core offer alignment, commercial/switching intent):

- **Money / Target (`>= 60/100`):** High commercial or solution intent matching core services/products.
- **Support (`>= 60/100`):** Relevant mid-funnel, evaluation, or AEO question queries that funnel into Tier 1/2 pages.
- **Do-Not-Chase (`< 60/100`):** Off-ICP, zero-intent, DIY/freebie, or irrelevant queries.
  - **HARD RULE:** Any query with Business Relevance `< 60/100` **MUST** be placed in `STRATEGY.md -> Do-Not-Chase` regardless of high impressions, clicks, or current ranking position.
  - Downstream `palsync` `seo-*` skills and `growth-propose` must hard-filter out every entry in `Do-Not-Chase`.

---

## Step 6: Live SERP & Competitor Gap Discovery (`web-research-mcp`)

Use `web-research-mcp` to inspect live Google SERPs for:

1. **5–15 high-relevance target candidates (`>= 60/100`)** surfaced from Steps 2, 3, and 5 or product-marketing gaps.
2. **Comparison clusters:** `[Competitor] alternative`, `[Us] vs [Competitor]`, and `[A] vs [B]` for competitors in `.agents/competitors/*.md` and `competitors_domain`.

Apply the **Weak-SERP Proxy** to evaluate winnability without fabricating KD:
- Mark a cluster **`Winnable`** or **`Quick Win`** when live page-1 SERPs contain weak competitors such as:
  - Forums / Q&A threads (Reddit, Quora, community boards)
  - Thin local directories or boilerplate profile listings
  - Outdated blog posts (`>2` years old) with shallow coverage
  - Generic multi-category aggregators without dedicated solutions
- Record the **exact `web-research-mcp` SERP evidence URL**, the observed Weak-SERP signal, and the **Required SERP Format** mapped to `.agents/growth-templates/BLUEPRINTS.md` (`landing-service`, `comparison`, or `guide-aeo`).

---

## Step 7: Cannibalization & 1-Cluster-Per-URL Map

1. Assign **exactly one** primary keyword cluster (`>= 60/100` relevance, not in `Do-Not-Chase`) to each prioritized URL or template in `STRATEGY.md -> ## 4. Priority Existing Pages & Templates`.
2. Identify any competing URLs ranking for or targeting the same query/intent.
3. For every conflict, record one deterministic resolution in `STRATEGY.md -> ## 5. Cannibalization & Internal Linking Fixes`:
   - `consolidate + redirect` (merge content into winner URL and 301 redirect duplicate)
   - `differentiate intent` (re-scope one page to a distinct sub-intent and update headings/copy)
   - `canonicalize + re-link` (set canonical to winner and update internal anchor links)

---

## Step 8: Output Contract (`STRATEGY.md`)

1. Write or update `STRATEGY.md` strictly following the structure and all 7 sections/tables defined in `.agents/growth-templates/STRATEGY.template.md`:
   - Metadata header (`Last Updated`, `Business Type`, `Primary Conversion Goal`, `Telemetry Sources`)
   - `1. Site Template Map & 80/20 Tiers`
   - `Keyword Universe` + `Cluster Summary` (from Step 3)
   - `2. Do-Not-Chase (Disqualified Queries & Topics)`
   - `3. Competitor Landscape & Exploitable Gaps`
   - `4. Priority Existing Pages & Templates (1 Primary Cluster Per URL)`
   - `5. Cannibalization & Internal Linking Fixes`
   - `6. New Page Backlog (SERP-Validated via web-research-mcp)` + `Unvalidated Candidates`
   - `7. Decision Log` (append a dated entry recording this `seo-direction` run)
2. Summarize key tiers, top keyword clusters (with paid calls made, calls skipped, and cost), disqualified `Do-Not-Chase` traps, stale/missing competitor dossiers, and top priority targets so the user can proceed to `growth-propose`.
