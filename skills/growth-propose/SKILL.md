---
name: growth-propose
description: Stage 1 (Read-Only) discovery and CRM Project Tracker proposal generator. Diagnoses SEO, CRO, competitor, and design opportunities filtered by STRATEGY.md and outputs one atomic feature request per issue in proposals/NNN-slug.md. Never edits site code.
---

# `growth-propose` — Stage 1 Read-Only Discovery & Proposal Generator

Diagnose SEO, GEO, CRO, competitor, and design opportunities across the workspace and output atomic, evidence-backed proposals in `proposals/NNN-<slug>.md` with `Status: DRAFT`.

## Hard Rules

- **Strictly read-only on site code:** NEVER create, edit, or delete files in `pages/`, `fragments/`, `styles/`, `workflows/`, `pal.json`, or `sitemap.xml`. Only write inside `proposals/`.
- **Do-Not-Chase filter:** Hard-filter out every query and topic listed in `STRATEGY.md -> Do-Not-Chase` before running or acting on any SEO/CRO diagnosis.
- **No fabricated data:** Cite exact sources for every metric, proof point, or competitor claim (AuditHelm `audithelm_striking_distance` GSC, `audithelm_crawl_pages` crawl, `audithelm_dataforseo` snapshot; CLI fallback `palsync audithelm <command> --json`; `web-research-mcp` URL, `.agents/product-marketing.md`, or `<90`-day `.agents/competitors/<slug>.md`). Never fabricate KD, search volume, testimonials, metrics, or pricing.
- **Keyword data:** On-demand search volume and keyword difficulty come from `audithelm_keyword_metrics` (Google Ads volume at state/city level; `null` volume means no or low data, never 0; keyword difficulty is country-level; cached 30 days; per-client monthly spend cap). New keyword ideas with real volume come from `audithelm_keyword_ideas` (`mode`: `seeds`, `site`, `competitor_ranked`, or `gap` = keywords a competitor ranks for and the client does not); shortlist the ideas, then get KD from `audithelm_keyword_metrics`. `growth-propose` never calls `audithelm_keyword_metrics` or `audithelm_keyword_ideas`; it cites volume/KD from `STRATEGY.md` (written by `seo-direction`).
- **Analytics ground truth:** Assume no GA4, PostHog, or external experimentation or conversion tracking skills exist.
- **Banned modes & safe CLI:** Never invoke `/impeccable live` or `/impeccable generate`. Never run `palsync` sync/server CLI subcommands (`push`, `pull`, `status`, `validate`, `test`, or `pkill`/`kill` on `palsync`) from bash, and do not call `pal_push` in Stage 1.

---

## Step 1: Prerequisites (Read Context & Prevent Duplicates)

1. Read `STRATEGY.md`.
   - **HARD STOP if missing:** Stop immediately and instruct the user to run `seo-direction` first.
2. Read `.agents/product-marketing.md` (ICP, offers, pricing, proof points, VoC objections), `PRODUCT.md`, and `DESIGN.md` (tokens, patterns, tone only).
3. Read relevant `.agents/competitors/*.md` dossiers when evaluating comparison or competitive opportunities.
4. Read all existing files in `proposals/*.md` to:
   - Determine the next sequential zero-padded prefix `NNN` (`001`, `002`, ...).
   - Prevent duplicate proposals for an already-open `DRAFT` or `APPROVED` issue/URL/template.

---

## Step 2: Select Discovery Scope

Support any of these 4 invocation scopes (default to `site-wide` if unspecified):

1. `site-wide` — Audit templates first (Level 1/2 leverage), then Tier 1 money pages, technical SEO blockers, and top P1 new-page backlog items.
2. `template:<name>` — Focus on a shared PalBuilder template/archetype (e.g., `template:service`, `template:compare`) and its shared fragments/CSS.
3. `url:<path>` — Deep-dive a single Tier 1 or Tier 2 URL.
4. `new-pages` — Evaluate P1/P2 entries from `STRATEGY.md -> New Page Backlog` for `new-page` proposals.

---

## Step 3: Run Read-Only Diagnostics

Execute only read-only checks relevant to the chosen scope:

1. **SEO / GEO Diagnostics (`palsync` skills):**
   - Run `seo-triage`, `seo-striking`, and `seo-geo` on scoped URLs/templates.
   - Immediately discard any query or recommendation matching `STRATEGY.md -> Do-Not-Chase` (or scoring `<60/100` business relevance).
2. **Visual Baseline (`palsync screenshot`):**
   - Capture read-only screenshots at **`1440px`**, **`768px`**, and **`390px`** viewports.
   - For `template:<name>`, capture **2–3 representative URLs** sharing that template.
3. **CRO Analysis (`cro` skill):**
   - Evaluate above-the-fold clarity, CTA alignment with `STRATEGY.md -> Primary Conversion Goal`, trust/proof placement, and VoC objection handling using `.agents/product-marketing.md` + AuditHelm qualified queries + baseline screenshots.
4. **Design Audit (Read-Only `impeccable`):**
   - Run `/impeccable critique` and `/impeccable audit` in read-only mode using the appropriate mode:
     - `Persuade` for marketing, service, comparison, and pricing pages.
     - `Read` for documentation, AEO guides, and blog pages.
     - `Operate` for application/console UI.
5. **Impact Analysis (`palsync impact context`):**
   - Whenever a finding touches a shared fragment, template, or global stylesheet, run `palsync impact context` to enumerate every downstream route affected.

---

## Step 4: Enforce Atomic Granularity & Proposal Types

Write **one atomic issue, page, or template per proposal file** (`proposals/NNN-<slug>.md`) formatted for direct copy-paste into a CRM Project Tracker.

- **Valid `Type` values (exact):**
  - `template-update` — Shared template, fragment, or design-system CSS update affecting multiple pages.
  - `tier1-page-optimize` — Full Pass A + Pass B + Pass C (`/impeccable layout` + steering + `polish`) optimization of a Tier 1 money page.
  - `tier2-page-refresh` — Targeted Pass A + Pass B + Pass C (`/impeccable normalize` + `polish`) refresh of a Tier 2 page.
  - `new-page` — New page extending a locked blueprint (`landing-service`, `comparison`, or `guide-aeo`) in `.agents/growth-templates/BLUEPRINTS.md`.
    - **Dossier freshness gate:** If `Required Blueprint: comparison`, verify a dated `.agents/competitors/<slug>.md` dossier **`<90` days old** exists. If missing or stale, do NOT draft the comparison copy—either block on refreshing the dossier (`competitor-profiling` + `web-research-mcp`) or note the prerequisite blocker explicitly.
  - `tech-seo` — Site-wide or route-level technical SEO fix (canonicals, redirects, sitemap, JSON-LD, crawlability).

---

## Step 5: Output Contract (`proposals/NNN-<slug>.md`)

1. Write each proposal to `proposals/NNN-<slug>.md` using `.agents/growth-templates/PROPOSAL.template.md` verbatim in section layout:
   - Header metadata with **`Status: DRAFT`**, `Project Tracker ID`, `Type`, `Target URL / Slug`, `Scoped Files`, `Target Keyword Cluster` (with `Do-Not-Chase` verification and volume/KD, or "no data", cited from the `STRATEGY.md` `## Keyword Universe` section; never a new `audithelm_keyword_metrics` call per proposal), and `Required Blueprint`.
   - `## Problem & Evidence (Copy to Project Tracker)` — AuditHelm data, CRO/Visual baseline findings (`1440px`/`768px`/`390px` + `impeccable` critique/audit), and `web-research-mcp` SERP / `<90`-day competitor dossier evidence.
   - `## Proposed Change (Copy to Project Tracker)` — Explicitly split into **Pass A (SEO/GEO)**, **Pass B (Copy/CRO)**, and **Pass C (Design)** lanes.
   - `## Impact & Verification Plan` — `palsync impact context` route list + test-instance verification gates.
   - `## Approval Notes` — Left ready for human reviewer feedback.
   - `## Verification Receipt` — Left as template placeholder for `growth-execute`.
2. After writing all proposals, present a **priority-sorted index** (ID, Title, Type, Target URL/Cluster, Scope Impact, File Link) and remind the user:
   - Review the `DRAFT` proposals (and optionally copy sections into their CRM Project Tracker).
   - Flip desired proposals from `Status: DRAFT` to **`Status: APPROVED`** before invoking `growth-execute`.
