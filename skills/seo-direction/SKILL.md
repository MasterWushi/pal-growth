---
name: seo-direction
description: Strategic SEO, query qualification, competitor gap discovery, and multi-page tiering using AuditHelm (GSC + AI visibility + crawl) and web-research-mcp. Run BEFORE growth-propose, seo-striking, or cro. Writes or updates STRATEGY.md.
---

# `seo-direction` — Strategic SEO & Growth Direction

Establish the site-wide SEO and growth strategy in `STRATEGY.md` before running `growth-propose`, `seo-striking`, or `cro`.

## Hard Rules

- **Write target:** Only write or update `STRATEGY.md` (using `.agents/growth-templates/STRATEGY.template.md`). Never edit site code (`pages/`, `fragments/`, `styles/`, `workflows/`, `pal.json`, `sitemap.xml`).
- **Context boundaries:** Keep brand tokens in `PRODUCT.md`/`DESIGN.md`, ICP/offers/pricing/proof in `.agents/product-marketing.md`, dated rival dossiers in `.agents/competitors/<slug>.md`, and strategic tiering/gaps in `STRATEGY.md`.
- **AuditHelm telemetry limits:** AuditHelm provides GSC (`queryPages`), crawl inventory (`getCrawlPages`), and fixed monthly DataForSEO snapshots. On-demand search volume and keyword difficulty come from `audithelm_keyword_metrics` (Google Ads volume at state/city level; `null` volume means no or low data, never 0; keyword difficulty is country-level; cached 30 days; per-client monthly spend cap). New keyword ideas with real volume come from `audithelm_keyword_ideas` (`mode`: `seeds`, `site`, `competitor_ranked`, or `gap` = keywords a competitor ranks for and the client does not); shortlist the ideas, then get KD from `audithelm_keyword_metrics`. Never fabricate KD or search volume.
- **Analytics ground truth:** Assume no GA4, PostHog, or external experimentation or conversion tracking skills exist; rely solely on AuditHelm and `web-research-mcp`.
- **Safe CLI rule:** Never run `palsync` sync/server CLI subcommands (`push`, `pull`, `status`, `validate`, `test`, or `pkill`/`kill` on `palsync`) from bash. Use `pal_*` MCP tools for any sync, and offline helpers (`palsync audithelm ...`, `palsync seo ...`) only when needed.

---

## Step 1: Prerequisites (Read Context First)

1. Read `.agents/product-marketing.md`.
   - **HARD STOP if missing:** Stop immediately and instruct the user to run `product-marketing` first so ICP, offers, pricing, verified proof points, and Voice-of-Customer (VoC) objections exist before qualifying keywords.
2. Read all existing competitor dossiers in `.agents/competitors/*.md`.
   - Flag any key competitor missing a dossier or any dossier dated **`>90` days old** (`STALE (>90d)`). Comparison pages cannot be proposed until dossiers are `<90` days old (refresh via `competitor-profiling` + `web-research-mcp`).
3. Read existing `STRATEGY.md` (if present) so prior `Decision Log` entries and validated strategy decisions are preserved.

---

## Step 2: Pull Telemetry (AuditHelm)

Gather available ground-truth telemetry from AuditHelm MCP tools / snapshots:

1. **Search performance:** GSC `queryPages` (clicks, impressions, CTR, average position, landing page URLs).
2. **Site inventory:** `getCrawlPages` (live URLs, status codes, titles, headings, template patterns).
3. **AI Visibility & Monthly DataForSEO Snapshots:**
   - `competitors_domain` overlap signals.
   - Tracked AI Overview citations and LLM mentions.
   - Backlinks, referring domains, Maps pack, and GBP info/reviews (mine GBP reviews for real VoC phrases and objections).
4. **Reminder:** Do not guess or invent `keyword_difficulty`, `search_volume`, or `domain_intersection` metrics; get keyword ideas from `audithelm_keyword_ideas`, KD and volume from `audithelm_keyword_metrics`, and report a `null` volume as "no data". Use `web-research-mcp` in Step 5 for live SERP validation.

---

## Step 3: Map Site Templates & 80/20 Tiers

Group all crawled URLs from `getCrawlPages` by PalBuilder template/archetype (e.g., `/services/*`, `/compare/*`, `/locations/*`, `/guides/*`, `/blog/*`) and assign 80/20 tiers:

- **Tier 1 (Max 5–10 Money Pages):** Highest revenue and conversion impact (core commercial landing pages, primary `landing-service` pages). Receives full SEO + Copy + `/impeccable layout` + steering + `polish`.
- **Tier 2 (Supporting & Compare Pages):** `[Us] vs [Competitor]`, `[Competitor] alternative`, secondary service, and location pages (`comparison`, secondary `landing-service`). Receives SEO + Copy + `/impeccable normalize` + `polish`.
- **Tier 3 (Long-Tail & Guides/Blog):** Informational and AEO pages (`guide-aeo`). Inherits template-level fixes + `seo-autofix`.

Record the template breakdown in `STRATEGY.md` -> `## 1. Site Template Map & 80/20 Tiers`.

---

## Step 4: Qualify Existing GSC Queries (Anti-Noise Filter)

Score every meaningful query from AuditHelm `queryPages` for **Business Relevance (`0–100`)** against `.agents/product-marketing.md` (ICP fit, core offer alignment, commercial/switching intent):

- **Money / Target (`>= 60/100`):** High commercial or solution intent matching core services/products.
- **Support (`>= 60/100`):** Relevant mid-funnel, evaluation, or AEO question queries that funnel into Tier 1/2 pages.
- **Do-Not-Chase (`< 60/100`):** Off-ICP, zero-intent, DIY/freebie, or irrelevant queries.
  - **HARD RULE:** Any query with Business Relevance `< 60/100` **MUST** be placed in `STRATEGY.md -> Do-Not-Chase` regardless of high impressions, clicks, or current ranking position.
  - Downstream `palsync` `seo-*` skills and `growth-propose` must hard-filter out every entry in `Do-Not-Chase`.

---

## Step 5: Live SERP & Competitor Gap Discovery (`web-research-mcp`)

Use `web-research-mcp` to inspect live Google SERPs for:

1. **5–15 high-relevance target candidates (`>= 60/100`)** surfaced from Step 2/4 or product-marketing gaps.
2. **Comparison clusters:** `[Competitor] alternative`, `[Us] vs [Competitor]`, and `[A] vs [B]` for competitors in `.agents/competitors/*.md` and `competitors_domain`.

Apply the **Weak-SERP Proxy** to evaluate winnability without fabricating KD:
- Mark a cluster **`Winnable`** or **`Quick Win`** when live page-1 SERPs contain weak competitors such as:
  - Forums / Q&A threads (Reddit, Quora, community boards)
  - Thin local directories or boilerplate profile listings
  - Outdated blog posts (`>2` years old) with shallow coverage
  - Generic multi-category aggregators without dedicated solutions
- Record the **exact `web-research-mcp` SERP evidence URL**, the observed Weak-SERP signal, and the **Required SERP Format** mapped to `.agents/growth-templates/BLUEPRINTS.md` (`landing-service`, `comparison`, or `guide-aeo`).

---

## Step 6: Cannibalization & 1-Cluster-Per-URL Map

1. Assign **exactly one** primary keyword cluster (`>= 60/100` relevance, not in `Do-Not-Chase`) to each prioritized URL or template in `STRATEGY.md -> ## 4. Priority Existing Pages & Templates`.
2. Identify any competing URLs ranking for or targeting the same query/intent.
3. For every conflict, record one deterministic resolution in `STRATEGY.md -> ## 5. Cannibalization & Internal Linking Fixes`:
   - `consolidate + redirect` (merge content into winner URL and 301 redirect duplicate)
   - `differentiate intent` (re-scope one page to a distinct sub-intent and update headings/copy)
   - `canonicalize + re-link` (set canonical to winner and update internal anchor links)

---

## Step 7: Output Contract (`STRATEGY.md`)

1. Write or update `STRATEGY.md` strictly following the structure and all 7 sections/tables defined in `.agents/growth-templates/STRATEGY.template.md`:
   - Metadata header (`Last Updated`, `Site Archetype`, `Primary Conversion Goal`, `Telemetry Sources`)
   - `1. Site Template Map & 80/20 Tiers`
   - `2. Do-Not-Chase (Disqualified Queries & Topics)`
   - `3. Competitor Landscape & Exploitable Gaps`
   - `4. Priority Existing Pages & Templates (1 Primary Cluster Per URL)`
   - `5. Cannibalization & Internal Linking Fixes`
   - `6. New Page Backlog (SERP-Validated via web-research-mcp)`
   - `7. Decision Log` (append a dated entry recording this `seo-direction` run)
2. Summarize key tiers, disqualified `Do-Not-Chase` traps, stale/missing competitor dossiers, and top priority targets so the user can proceed to `growth-propose`.
