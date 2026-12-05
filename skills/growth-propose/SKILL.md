---
name: growth-propose
description: Stage 1 (Read-Only) discovery and CRM Project Tracker proposal generator. Diagnoses SEO, CRO, competitor, and design opportunities filtered by STRATEGY.md and outputs one atomic feature request per issue in proposals/NNN-slug.md. Never edits site code.
---

# `growth-propose` — Stage 1 Read-Only Discovery & Proposal Generator

Diagnose SEO, GEO, CRO, competitor, and design opportunities across the workspace and output atomic, evidence-backed proposals in `proposals/NNN-<slug>.md` with the header line `- **Status:** DRAFT`.

## Hard Rules

- **Strictly read-only on site code:** NEVER create, edit, or delete files in `pages/`, `fragments/`, `styles/`, `workflows/`, `pal.json`, or `sitemap.xml`. Only write inside `proposals/`.
- **Do-Not-Chase filter:** Hard-filter out every query and topic listed in `STRATEGY.md -> Do-Not-Chase` before running or acting on any SEO/CRO diagnosis.
- **No fabricated data:** Cite exact sources for every metric, proof point, or competitor claim (AuditHelm `audithelm_striking_distance` GSC, `audithelm_crawl_pages` crawl, `audithelm_dataforseo` snapshot; CLI fallback `palsync audithelm <command> --json`; `web-research-mcp` URL, `.agents/product-marketing.md`, or `<90`-day `.agents/competitors/<slug>.md`). Never fabricate KD, search volume, testimonials, metrics, or pricing.
- **Shared rules & keyword data:** AuditHelm limits, analytics rule, and profile rule: see the `pal-growth` block in `CLAUDE.md`. `growth-propose` never calls `audithelm_keyword_metrics` or `audithelm_keyword_ideas`; it cites volume/KD from `STRATEGY.md` (written by `seo-direction`).
- **Banned modes & safe CLI:** Never invoke `/impeccable live` or `/impeccable generate`. Never run `palsync` sync/server CLI subcommands (`push`, `pull`, `status`, `validate`, `test`, or `pkill`/`kill` on `palsync`) from bash, and do not call `pal_push` in Stage 1.

---

## Step 1: Prerequisites (Read Context & Prevent Duplicates)

1. Read `STRATEGY.md`.
   - **HARD STOP if missing:** Stop immediately. Say that `STRATEGY.md` is missing and that the `seo-direction` skill makes it (or `growth-init` on a first setup).
2. Read `.palsync/growth-profile.json` and only the matching section of `.agents/growth-templates/PLAYBOOKS.md`, plus `.agents/product-marketing.md` (ICP, offers, pricing, proof points, VoC objections), `PRODUCT.md`, and `DESIGN.md` (tokens, patterns, tone only).
   - **HARD STOP if `.agents/product-marketing.md` is missing:** Say that the file is missing and that the `product-marketing` skill makes it (or `growth-init` on a first setup).
3. Read relevant `.agents/competitors/*.md` dossiers when evaluating comparison or competitive opportunities.
   - If a dossier needed for a comparison is missing or `>90` days old, name the `.agents/competitors/<slug>.md` file and the `competitor-profiling` skill that makes it.
4. Read all existing files in `proposals/*.md` to:
   - Determine the next sequential zero-padded prefix `NNN` (`001`, `002`, ...).
   - Prevent duplicate proposals for an already-open `DRAFT` or `APPROVED` defect, URL, or template (see the Step 4 overlap check).

---

## Step 2: Select Discovery Scope

Support any of these 4 invocation scopes (default to `site-wide` if unspecified):

1. `site-wide` — Audit templates first (Level 1/2 leverage), then Tier 1 money pages, technical SEO blockers, and top P1 new-page backlog items.
2. `template:<name>` — Focus on a shared PalBuilder template/archetype (e.g., `template:service`, `template:compare`) and its shared fragments/CSS.
3. `url:<path>` — Deep-dive a single Tier 1 or Tier 2 URL.
4. `new-pages` — Evaluate P1/P2 entries from `STRATEGY.md -> New Page Backlog` for `new-page` proposals.

---

## Step 3: Run Read-Only Diagnostics

Execute only read-only checks relevant to the chosen scope.

- **One URL at a time:** For each scoped URL (or each representative URL of a template): capture, critique, write the finding to `proposals/.work/<url-slug>.md`, then drop the screenshots from the working set before the next URL. If your agent supports subagents, run one subagent per URL and give it only: the URL, the matching section of `.agents/growth-templates/PLAYBOOKS.md`, the relevant `STRATEGY.md` rows (including `Do-Not-Chase`), and the output path `proposals/.work/<url-slug>.md`.
- **Load external skills on demand:** Load `cro` and `impeccable` only for proposal types that need a visual or CRO finding (`tier1-page-optimize`, `tier2-page-refresh`, `new-page`, or a visual `template-update`). Skip them for `tech-seo` or non-visual `template-update` work. When loading either skill, read only the reference files the chosen mode (`Persuade`, `Read`, or `Operate`) needs.

**Stage 1 checks by proposal type (required):**
- `tier1-page-optimize`, `tier2-page-refresh`, `new-page`: a baseline `screenshot` of the current test instance at **`1440px`**, **`768px`**, and **`390px`** plus `/impeccable critique` are required before the proposal is written. Baseline screenshots are read-only and allowed. If a check cannot run, do not write the proposal; report the exact error.
- `tech-seo`, or `template-update` with no visual change: write `N/A: <reason>` in `CRO / Visual Finding` (for example `N/A: canonical tag only; no visible change`).
- Never write "Not assessed" with no reason.

1. **SEO / GEO Diagnostics (`palsync` skills):**
   - Run `seo-triage`, `seo-striking`, and `seo-geo` on scoped URLs/templates.
   - Immediately discard any query or recommendation matching `STRATEGY.md -> Do-Not-Chase` (or scoring `<60/100` business relevance).
2. **Visual Baseline (`palsync screenshot`):**
   - Capture read-only screenshots at **`1440px`**, **`768px`**, and **`390px`** viewports.
   - For `template:<name>`, capture **2–3 representative URLs** sharing that template.
   - **WEB page routing:** `pal_screenshot` and `palsync screenshot` build `<landing>/index.html/<page>` when the pal lands on `/index.html`, and so render the HOME page. Pass the page as `../<page>.html` (for example `../garage-floor-coatings.html`) and always pass `expect: ["<H1 text>"]`. A result without `STATE: VERIFIED` is a FAIL, not evidence. Do not pass `action`/`params` to a web pal.
   - **Widths:** `pal_screenshot` has only `desktop` (1280) and `mobile` (390). For exact `1440px`/`768px`/`390px`, run a Playwright script in a temp dir (not in the repo):
     1. Get the public token URL: `palsync preview --workflow web --no-open` prints `url=https://<host>/cp-test-PAL-.../`.
     2. Per width, open a new browser context with that viewport. Go to the token URL first (it sets the session cookie), then go to `<origin>/<page>`.
     3. Check that the `h1` text matches the expected H1 and that `documentElement.scrollWidth` equals the viewport width. Save a `fullPage` PNG.
   - Do not use `curl` or `impeccable shot <url>` on the token or page URL alone. Without the session they return `Test pal expired`. `impeccable shot` has no cookie option. Use the Playwright PNGs as the critique input.
   - **Fallback wording** (use only when no valid capture is possible): `Baseline not captured: <exact error>. Visual critique skipped; assessed from pal_fetch HTML only.` Mark the proposal's baseline line with this text. Do not claim a visual finding.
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

Write **one problem and one reviewer decision per proposal file** (`proposals/NNN-<slug>.md`) formatted for direct copy-paste into a CRM Project Tracker. The unit is the problem, not the page.

- **Atomicity rule:**
  - One proposal = **one root cause** + one change the reviewer can approve or reject on its own.
  - One proposal can touch many pages when one root cause causes the problem on all of them (for example, one template fix).
  - Split into separate proposals when any of these differ: root cause, lane (SEO / Copy / Design), verification method, or an owner decision that blocks one part.
  - Technical defects (H1 count, canonical, meta, schema, redirects, sitemap) are always their own `tech-seo` or `template-update` proposal. Never bundle them into a page proposal.
  - A part that waits on an owner fact (for example "which email is correct") is its own proposal with `Owner decision needed:` filled in. Write and show the proposals first; do not ask the owner the question before the proposals exist.
- **Overlap check (required before writing each proposal):** Search open proposals (the `**Status:**` value is `DRAFT` or `APPROVED`; legacy files can have a second `Status:` label before the value) for the same scoped files and the same defect. If one exists, extend it or link the new proposal with `Depends on: <id>`; never write a second proposal for the same defect.
- **Valid `Type` values (exact):**
  - `template-update` — Shared template, fragment, or design-system CSS update affecting multiple pages.
  - `tier1-page-optimize` — Full Pass A + Pass B + Pass C (`/impeccable layout` + steering + `polish`) content/design optimization of a Tier 1 money page for **one keyword cluster** from `STRATEGY.md -> Keyword Universe`. No technical defects.
  - `tier2-page-refresh` — Targeted Pass A + Pass B + Pass C (`/impeccable normalize` + `polish`) content/design refresh of a Tier 2 page for **one keyword cluster** from `STRATEGY.md -> Keyword Universe`. No technical defects.
  - `new-page` — New page extending a locked blueprint (`landing-service`, `comparison`, or `guide-aeo`) in `.agents/growth-templates/BLUEPRINTS.md`.
    - **Dossier freshness gate:** If `Required Blueprint: comparison`, verify a dated `.agents/competitors/<slug>.md` dossier **`<90` days old** exists. If missing or stale, do NOT draft the comparison copy—either block on refreshing the dossier (`competitor-profiling` + `web-research-mcp`) or note the prerequisite blocker explicitly.
  - `tech-seo` — Site-wide or route-level technical SEO fix (H1 count, canonicals, meta, redirects, sitemap, JSON-LD, crawlability).
- **Worked example (MLC, bundled proposals split):**
  - 001 "One H1 and a canonical tag on every page" → `001` H1 count (`template-update`) + `00x` canonical tag (`template-update`).
  - 002 "Contact email + legal-page descriptions" → email fix (`Owner decision needed:` which email is correct) + legal-page meta descriptions (`tech-seo`).
  - 003 "Home duplicate H1s + Utah County local signals" → H1s are already in 001 (drop them; link with `Depends on: 001`) + local-signals `tier1-page-optimize` for one cluster.

---

## Step 5: Output Contract (`proposals/NNN-<slug>.md`)

0. **Re-read before each proposal:** Before writing each `proposals/NNN-<slug>.md` file from the `proposals/.work/<url-slug>.md` findings, re-read `STRATEGY.md -> Do-Not-Chase`, the Step 4 atomicity rule, and open `proposals/*.md` (overlap check).
1. Write each proposal to `proposals/NNN-<slug>.md` using `.agents/growth-templates/PROPOSAL.template.md` verbatim in section layout:
   - Header metadata with `- **Status:** DRAFT` (the value only; no second label), `Project Tracker ID`, `Type`, `Target URL / Slug`, `Scoped Files`, `Target Keyword Cluster` (with `Do-Not-Chase` verification and volume/KD, or "no data", cited from the `STRATEGY.md` `## Keyword Universe` section; never a new `audithelm_keyword_metrics` call per proposal), `Required Blueprint`, `Depends on:` (`none` or proposal ids), and `Owner decision needed:` (`none` or the question).
   - `## Problem & Evidence (Copy to Project Tracker)` — AuditHelm data, CRO/Visual baseline findings (`1440px`/`768px`/`390px` + `impeccable` critique/audit), and `web-research-mcp` SERP / `<90`-day competitor dossier evidence.
   - `## Proposed Change (Copy to Project Tracker)` — Explicitly split into **Pass A (SEO/GEO)**, **Pass B (Copy/CRO)**, and **Pass C (Design)** lanes.
   - `## Impact & Verification Plan` — `palsync impact context` route list + test-instance verification gates.
   - `## Approval Notes` — Left ready for human reviewer feedback.
   - `## Verification Receipt` — Left as template placeholder for `growth-execute`.
2. **Reply order (fixed).** After writing all proposals, reply in this order:
   1. The **priority-sorted index** (ID, Title, Type, Target URL/Cluster, Scope Impact, File Link).
   2. The list of `Owner decision needed` questions, each with its proposal ID (or "none").
   3. The approval reminder:
      - Review the `DRAFT` proposals (and optionally copy sections into their CRM Project Tracker).
      - Flip desired proposals from `DRAFT` to `APPROVED` before invoking `growth-execute`: type `APPROVED` as the `**Status:**` value (`- **Status:** APPROVED`).
   - Never ask an owner question before the index is shown. Put an open question in the proposal's `Owner decision needed:` field, not in an early reply.
