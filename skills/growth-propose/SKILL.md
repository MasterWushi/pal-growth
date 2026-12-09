---
name: growth-propose
description: Stage 1 (Read-Only) discovery and CRM Project Tracker proposal generator. Diagnoses SEO, CRO, competitor, AI-visibility, off-site, and team tracker-task opportunities guided by PLAYBOOKS.md and STRATEGY.md, filters false findings, handles safe deletes, and outputs atomic proposals in proposals/NNN-slug.md. Never edits site code.
---

# `growth-propose` — Stage 1 Read-Only Discovery & Proposal Generator

Diagnose SEO, GEO, CRO, competitor, AI-visibility, off-site, and team tracker-task opportunities across the workspace and output atomic, scored, forecast-backed proposals in `proposals/NNN-<slug>.md` with `- **Status:** DRAFT`.

## Hard Rules

- **Strictly read-only on site code:** NEVER create, edit, or delete files in `pages/`, `fragments/`, `styles/`, `workflows/`, `pal.json`, or `sitemap.xml`. Write only inside `proposals/`, `.palsync/growth-data/` (raw tool output), `.palsync/growth-ignored-findings.json`, `.palsync/growth-keywords.json` (`links` only, saved `audithelm_keyword_ideas` rows), and `STRATEGY.md -> ## 7. Decision Log` (on `delete NNN`, `audit`, or a `links` paid-call cost row). Delete a proposal file only via `growth-propose delete NNN` (never by hand; prefer `REJECTED` with `Rejected Reason` starting with `false positive:`, `duplicate of NNN:`, or `out of scope:`).
- **Do-Not-Chase filter:** Hard-filter out every query and topic listed in `STRATEGY.md -> Do-Not-Chase` before running or acting on any SEO/CRO diagnosis.
- **No fabricated data:** Cite exact sources for every metric, proof point, or competitor claim (AuditHelm `audithelm_striking_distance` GSC, `audithelm_triage` findings and `audithelm_requirements`, `audithelm_crawl_pages` crawl, `audithelm_dataforseo` snapshot; CLI fallback `pal-growth audithelm <command> --json`; `web-research-mcp` URL, `.agents/product-marketing.md`, or `<90`-day `.agents/competitors/<slug>.md`). Never fabricate KD, search volume, CTR curves, testimonials, metrics, or pricing.
- **No AuditHelm writes:** Never call `audithelm_update_finding`. Changing a finding's status, assignee, or notes back in AuditHelm is an external change the owner has not approved; the findings seed writes local proposal files only.
- **Shared rules & keyword data:** AuditHelm limits: see `.agents/growth-templates/STRATEGY.template.md` (AuditHelm Telemetry Limits). Analytics rule and profile rule: see the `pal-growth` block in `CLAUDE.md`. `growth-propose` never calls `audithelm_keyword_metrics`; it cites volume/KD from `STRATEGY.md` (written by `seo-direction`). Only `links` may call `audithelm_keyword_ideas` (`competitor_ranked`, `gap`) per `Keyword Discovery Reference` if `.palsync/growth-keywords.json` lacks fresh rows.
- **Banned modes & safe CLI:** Never invoke `/impeccable live` or `/impeccable generate`. Never run `palsync` sync/server CLI subcommands (`push`, `pull`, `status`, `validate`, `test`, or `pkill`/`kill` on `palsync`) from bash, and do not call `pal_push` in Stage 1.

---

## Step 1: Prerequisites (Read Context & Prevent Duplicates)

0. **Business profile & playbook gate:** Follow the **Business profile rule** in the `pal-growth` block in `CLAUDE.md`. Read `.palsync/growth-profile.json`; if missing, ask the owner once for business type, sales motion, primary conversion, and market, write the file, and continue (**HARD STOP** if the owner does not answer). Then read **only** the matching `## <playbook>` section of `.agents/growth-templates/PLAYBOOKS.md` (`b2b-saas`, `local-service`, `ecommerce`, `professional-services`, `publisher`; `other` -> `generic`, and tell the owner no type-specific evidence exists yet).
1. Read `STRATEGY.md` (including `## Keyword Map`, `### Cluster Summary` `Winnability`, `## Hubs`, and `.palsync/growth-data/` GSC summaries when computing site CTR).
   - **HARD STOP if missing:** Stop immediately. Say that `STRATEGY.md` is missing and that `seo-direction` makes it (or `growth-init` on a first setup).
   - **HARD STOP (keyword map):** If `STRATEGY.md` has no `## Keyword Map` section or no numeric `Winnability` column in `### Cluster Summary`, stop before keyword-targeted proposals (`tier1-page-optimize`, `tier2-page-refresh`, `new-page`). Tell the owner to run `seo-direction` to refresh `STRATEGY.md`. Other types can continue.
   - **HARD STOP (profile stamp):** Compare `STRATEGY.md -> Profile confirmedAt` with `confirmedAt` in `.palsync/growth-profile.json`. If the stamp is missing or differs, stop. Tell the owner that `STRATEGY.md` predates the current profile and to run `seo-direction` first.
   - Read the latest `Calibration` row per `Type` in `STRATEGY.md -> ## 7. Decision Log` (Step 4 uses them).
2. Read `.agents/product-marketing.md` (ICP, offers, pricing, proof points, VoC objections, `## Tested Learnings`), `PRODUCT.md`, and `DESIGN.md` (tokens, patterns, tone only).
   - **HARD STOP if `.agents/product-marketing.md` is missing:** Say that the file is missing and that `product-marketing` makes it (or `growth-init` on a first setup).
3. Read relevant `.agents/competitors/*.md` dossiers when evaluating comparison or alternatives opportunities.
   - If a dossier needed for a comparison/alternatives page is missing or `>90` days old, name `.agents/competitors/<slug>.md` and the `competitor-profiling` skill that makes it.
4. Read all existing `proposals/*.md` and deleted IDs in `STRATEGY.md -> ## 7. Decision Log` to get the next sequential zero-padded prefix `NNN` (`001`, `002`, ...; never reuse a deleted ID), note open `Stale:` proposals, check for open overlaps, and check `REJECTED` proposals for the same target and defect (Step 4).

---

## Step 2: Select Discovery Scope (or `delete NNN`)

Support any of these 11 scopes (default to `site-wide` if unspecified), or `delete NNN`:

1. `site-wide` — Audit in the matching `PLAYBOOKS.md` **Order of work** (`b2b-saas`: confirmed CRO breakage and AI crawler access -> homepage/pricing/demo-trial path -> BOFU pages -> off-site -> guides; `local-service`: confirmed CRO breakage -> GBP/reviews alignment -> dedicated service/geo pages -> links; `ecommerce`: confirmed cart/checkout breakage -> category/listing pages before product pages -> buying guides; `professional-services`: confirmed lead-response/form breakage -> service and location pages -> content; `publisher`: Discover eligibility and article/topic coverage -> subscription path -> article/topic hubs; `other`: confirmed CRO breakage -> `primaryConversion` pages).
2. `template:<name>` — Focus on a shared PalBuilder template/archetype (e.g., `template:service`, `template:compare`) and its shared fragments/CSS.
3. `url:<path>` — Deep-dive a single Tier 1 or Tier 2 URL.
4. `new-pages` — Evaluate P1/P2 entries from `STRATEGY.md -> New Page Backlog` for `new-page` proposals.
5. `audithelm` — Findings only: turn current AuditHelm check findings into proposals with Step 3.6. Skip screenshots, CRO, and design work unless the mapped `Type` requires them.
6. `audit` — Check all proposals together (broken IDs, missing `Depends on`, duplicates, release order, old/stale items, keyword conflicts, missing fields) per `Audit and Import` in `.agents/growth-templates/PROPOSAL.template.md`, regenerate `proposals/README.md`, and end with the Step 5.3 due reminder.
7. `import` — Turn a file path or pasted list into checked `DRAFT` proposals (with `- **Source:**`) per `Audit and Import` in `.agents/growth-templates/PROPOSAL.template.md`, and end with the Step 5 reply and due reminder.
8. `snippets` — Title and meta description rewrites for positions 1–7 (`audithelm_striking_distance` `{"minImpressions":0,"minPos":0,"maxPos":7}`, 25/25/100 cap) per `.agents/growth-templates/STRATEGY.template.md -> ## SEO Targeting Reference` (Pass A only, `Goal Metric: clicks`).
9. `decay` — Pages losing clicks across saved `.palsync/growth-data/gsc-<period.end>.json` snapshots (at least 28 days apart; else `skipped: not enough history`) per `## SEO Targeting Reference` (also receives AuditHelm `search-traffic-drop` findings).
10. `cannibalization` — Detect, confirm, and resolve competing URLs using `## SEO Targeting Reference` section 4 (`tech-seo` or `tier2-page-refresh`, `Goal Metric: clicks`).
11. `links` — Off-site link prospects (max 10 per target type, no paid links/swaps/networks) from `audithelm_keyword_ideas` (`competitor_ranked`, `gap`), `web-research-mcp`, and `PLAYBOOKS.md` link targets per `## SEO Targeting Reference` (`off-site`, or `new-page` for a linkable tool/data page).
12. `delete NNN` (`growth-propose delete NNN`) — Follow `Proposal Hygiene Reference` in `.agents/growth-templates/PROPOSAL.template.md`: refuse if status is `SHIPPED_TEST` or later, fix or remove every reference to `NNN` (`Depends on`, `Supersedes`, `Reverts`, other proposal text, `STRATEGY.md` Decision Log), record AuditHelm false positives in `.palsync/growth-ignored-findings.json`, delete the file, log to `Decision Log` (never reuse `NNN`), regenerate `proposals/README.md`, and stop.

- **Worksheets:** For `links`, load the link-vetting log and disavow log sections of `.agents/growth-templates/WORKSHEETS.template.md`; for a `local-service` profile, load the citation audit and service area sections. Fill each in `.palsync/growth-worksheets/<sheet-slug>.md` (copy only that section on first fill).
- **Sites with little data (few clicks):** When `audithelm_triage.searchConsole.clicks` (site total, latest 28 days) is below 100 (default; if missing, write `site clicks unknown` and use the normal order), sort by this priority group first and by `Score` inside each group, and say why: (1) commercial pages matching search intent with briefs, (2) `links`, (3) `snippets` and `decay` (snippet and decay work needs click data to give results; write `skipped: not enough history` or state data is too small and write no proposal when data is missing or below threshold).

---

## Step 3: Run Read-Only Diagnostics

Execute only read-only checks relevant to the chosen scope.

- **One URL at a time:** For each scoped URL (or 2–3 representative URLs of a template): capture, critique, write the finding to `proposals/.work/<url-slug>.md`, then drop the screenshots from the working set before the next URL. If your agent supports subagents, run one subagent per URL and give it only: the URL, the matching section of `.agents/growth-templates/PLAYBOOKS.md`, the relevant `STRATEGY.md` rows (including `Do-Not-Chase`), and the output path `proposals/.work/<url-slug>.md`.
- **Load external skills on demand:** Load `cro` for `cro-update` or CRO-scoped pages; load `impeccable` only for proposal types that need a visual finding (`tier1-page-optimize`, `tier2-page-refresh`, `new-page`, visual `cro-update`, or visual `template-update`). Skip both for `tech-seo`, `off-site`, `tracker-task`, or non-visual `template-update`. When loading either skill, read only the reference files the chosen mode (`Persuade`, `Read`, or `Operate`) needs. Load `link-building` and `directory-submissions` only for the `links` scope, `content-strategy` only for hub and `new-page` planning, and `free-tools` only for a free-tool `new-page`; `palsync` and `pal-growth` rules always win when they conflict.

**Stage 1 checks by proposal type (required):**
- `tier1-page-optimize`, `tier2-page-refresh`, `new-page`, or visual `cro-update` / `template-update` (excluding Pass A-only `snippets` updates): baseline `screenshot` of the test instance at **`1440px`**, **`768px`**, and **`390px`** plus `/impeccable critique` are required before writing the proposal. If a check cannot run, do not write the proposal; report the exact error (or use the fallback wording below only when no valid capture is possible).
- `tech-seo`, `off-site`, `tracker-task`, Pass A-only `snippets` updates, or non-visual `template-update` / `cro-update`: write `Not needed: <plain reason>` in `Page review` and `N/A: <reason>` in `## Builder Notes` (for example `N/A: canonical tag only; no visible change`). Never write "Not assessed" with no reason.

1. **SEO / GEO & AI Crawler Diagnostics (`pal-growth` skills + `STRATEGY.md`):**
   - For `site-wide`, `template:`, `url:`, and `new-pages`, run `seo-triage`, `seo-striking`, and `seo-geo` on scoped URLs/templates when they are installed. The `snippets`, `decay`, `cannibalization`, and `links` scopes use only the `## SEO Targeting Reference` procedures (AuditHelm and `web-research-mcp`), not these skills.
   - Immediately discard any query or recommendation matching `STRATEGY.md -> Do-Not-Chase` (or scoring `<60/100` business relevance).
   - **AI crawler check:** Join `tech-seo` diagnostics by verifying `STRATEGY.md -> Off-Site & AI Visibility` (`robots.txt` directives, indexation, CDN/bot protection) does not block LLM crawlers.
2. **Visual Baseline (`palsync screenshot`):**
   - Capture read-only screenshots at **`1440px`**, **`768px`**, and **`390px`** viewports (2–3 representative URLs for `template:<name>`).
   - **WEB page routing:** `pal_screenshot` and `palsync screenshot` build `<landing>/index.html/<page>` when the pal lands on `/index.html`, and so render the HOME page. Pass the page as `../<page>.html` (for example `../garage-floor-coatings.html`) and always pass `expect: ["<H1 text>"]`. A result without `STATE: VERIFIED` is a FAIL, not evidence. Do not pass `action`/`params` to a web pal.
   - **Widths:** `pal_screenshot` has only `desktop` (1280) and `mobile` (390). For exact `1440px`/`768px`/`390px`, run a Playwright script in a temp dir (not in the repo):
     1. Get the public token URL: `palsync preview --workflow web --no-open` prints `url=https://<host>/cp-test-PAL-.../`.
     2. Per width, open a new browser context with that viewport. Go to the token URL first (it sets the session cookie), then go to `<origin>/<page>`.
     3. Check that `h1` text matches the expected H1 and `documentElement.scrollWidth` equals the viewport width. Save a `fullPage` PNG.
   - Do not use `curl` or `impeccable shot <url>` on the token or page URL alone. Use the Playwright PNGs as the critique input.
   - **Fallback wording** (use only when no valid capture is possible): `Baseline not captured: <exact error>. Visual critique skipped; assessed from pal_fetch HTML only.`
3. **CRO & Self-Reported Attribution Analysis (`cro` skill + `PLAYBOOKS.md`):**
   - Evaluate above-the-fold clarity, CTA alignment with `STRATEGY.md -> Primary Conversion Goal`, proof placement, pricing visibility, and VoC objection handling using `PLAYBOOKS.md`, `.agents/product-marketing.md`, AuditHelm qualified queries, and baseline screenshots.
   - **Self-reported attribution check:** If the primary conversion form (demo/quote/contact) has no open-text `"How did you hear about us?"` field, write one `cro-update` proposal for it (`specs/EVIDENCE_V3.md` B, SaaS measurement).
4. **Design Audit (Read-Only `impeccable`):**
   - Run `/impeccable critique` and `/impeccable audit` in read-only mode (`Persuade` for marketing/service/comparison/pricing; `Read` for docs/AEO guides/blog; `Operate` for application/console UI) when a visual finding is needed.
5. **Impact Analysis (`palsync impact context`):**
   - Whenever a finding touches a shared fragment, template, or global stylesheet, run `palsync impact context` to list every affected downstream route.
6. **AuditHelm findings (`site-wide` and `audithelm` scope):**
   - **Seed (read-only):** Call `audithelm_triage` (default bounds, with `clientId`) and save the raw JSON to `.palsync/growth-data/<YYYY-MM-DD>/audithelm_triage.json`. Call `audithelm_requirements` with the `reqIds` of the kept findings and save that output too. Read only with `jq` or summaries.
   - **Filter & false-finding check:** Skip priority `information`. Triage already hides `Resolved` and `Dismissed`. Skip a finding with no current `results[]` row for its `reqId` and list it as `no current result`. Apply `Do-Not-Chase` to keyword or content findings. Check `.palsync/growth-ignored-findings.json` (skip `<90` days; re-check `>=90` days) and verify each remaining finding against the live page (a site-wide `search-traffic-drop` finding with no URL skips this check and goes straight to `decay` after dedupe; only a fresh live URL fetch can disprove it; exemptions are per URL, see the reference); if disproved, add `{"findingId", "reqId", "url", "reason", "checkedOn", "evidence"}` to `.palsync/growth-ignored-findings.json` and skip as `false positive` (see `PROPOSAL.template.md -> Proposal Hygiene Reference`). Never call `audithelm_update_finding`.
   - **Dedupe:** Search every `proposals/*.md` for `- **AuditHelm Finding:** <findingId>`. A match outside `REJECTED` skips the finding; name that proposal. A `REJECTED` match skips the finding unless the priority rose or the affected URLs are new since the rejection; then use the Step 4 `Supersedes` rule.
   - **Type map (write the plain reason in `## Problem & Evidence` and the technical basis in `## Builder Notes`):** `crawl`, `sitemaps`, `structured`, `security`, `international`, `links`, `onpage` -> `tech-seo`; use `template-update` when `palsync impact context` shows the affected URLs share one template or fragment. `performance` -> `template-update` for shared CSS/JS, else `tech-seo`. `ai-social` -> `tech-seo` for crawler access, else `off-site`. `gbp-*` -> `off-site`. `gsc-*` -> no proposal; list as `investigate in seo-direction`. `search-traffic-drop` -> route to the `decay` scope (`## SEO Targeting Reference`). `human` -> one proposal with `Owner decision needed:`, or skip with a reason. Unknown -> decide from the requirement `title`/`explanation` and state the basis.
   - **Atomicity:** One finding is one root cause and one proposal by default. When `palsync impact context` shows more than one template, split into one proposal per template; each part keeps the same findingId plus `(part N/M)`.
   - **Score hints:** Impact starts at `critical_blocker` = 5, `high_impact` = 4, `opportunity` = 3, refined by the GSC impact basis when data exists. Confidence = 5 (an AuditHelm check result is measured data). Every other Step 4 rule still applies: Forecast, Success Metric, Baseline, Pass C scope, visual checks for visual types, calibration, and the spec-29 learnings.
   - **Evidence:** `## Problem & Evidence` states the problem and affected count in plain words; `## Builder Notes` cites `reqId`, requirement `title`, `evaluationReason`, `affectedUrls`, `remediationHint`, `checkId`, and the source file path and date.
   - In the `site-wide` order of work (Step 2), `critical_blocker` findings count as "confirmed breakage" and go first.

---

## Step 4: Enforce Atomic Granularity, Scoring & Proposal Types

Write **one problem and one reviewer decision per proposal file** (`proposals/NNN-<slug>.md`) formatted for direct copy-paste into a CRM Project Tracker.

- **Atomicity rule:**
  - One proposal = **one root cause** + one change the reviewer can approve or reject on its own (may touch many pages when one root cause affects all, e.g., one template fix).
  - Split into separate proposals when root cause, lane (SEO / Copy / Design), verification method, or an owner decision differs.
  - Technical defects (H1 count, canonical, meta, schema, redirects, sitemap, AI crawler blocks) are always their own `tech-seo` or `template-update` proposal; never bundle them into a page proposal.
  - Put parts waiting on an owner fact (e.g., which email is correct) in their own proposal with `Owner decision needed:`. Write and show proposals first; never ask before proposals exist.
- **Overlap check (required before each proposal):** Search open proposals whose `**Status:**` value is `DRAFT`, `APPROVED`, `SHIPPED_TEST`, `PUBLISHED`, or `OWNER_DONE` (ignore a second `Status:` label in legacy files) for the same scoped files/target and defect. Extend or link via `Depends on: <id>`; never write a duplicate. **Keyword overlap refusal:** check `STRATEGY.md -> ## Keyword Map` and open proposals, and refuse a proposal whose `Primary Keyword` or `Secondary Keyword` is already the primary or secondary keyword of another URL; a `new-page` proposal requires a keyword with no existing page in `## Keyword Map`. `REJECTED` is **not** an open status: search `REJECTED` proposals for the same target and defect separately. Do not re-propose that idea unless it has new evidence; then write `- **Supersedes:** <rejected id>` and explain the new evidence in plain words in `## Problem & Evidence` (put IDs and file paths in `## Builder Notes`).
- **Opportunity score (required on every proposal):**
  - Score `Impact` (1–5), `Confidence` (1–5: `5` = measured data, `3` = SERP or dossier evidence, `2` = heuristic only; for keyword-targeted proposals, set `Confidence` from the cluster's `Winnability: 1-5` score in `STRATEGY.md -> ### Cluster Summary`), and `Effort` (1–5), and record `Score = Impact × Confidence ÷ Effort`.
  - **Impact basis:** The expected extra clicks or extra conversions per 28 days. Estimate clicks with the site's own GSC CTR by position from `.palsync/growth-data/` or `STRATEGY.md`: `GSC: impressions × (site CTR at target position − current CTR)`. For a CRO change that does not change traffic, estimate conversions as baseline search clicks × an evidence-backed conversion-rate lift; do not add clicks. For other changes, estimate conversions as extra clicks × the site conversion rate from `STRATEGY.md -> ## North Star`. Never invent a CTR curve or a conversion-rate lift. When a clicks estimate has `<20` GSC rows or no data (for example BOFU/new pages), write `Impact basis: playbook priority`. When a conversion estimate has no conversion rate or no evidence-backed lift, write `Impact basis: playbook priority`.
  - **Goal Metric (required):** Every proposal names the number it moves: `- **Goal Metric:** clicks`, `conversions`, or `none`. A proposal that moves neither number gets Impact 1, `Goal Metric: none`, and is listed last in the index with the note `does not move clicks or conversions`.
  - **Calibration adjustment:** Read the latest `Calibration` row for the proposal `Type`. If it shows `Y >= 3` and `X/Y < 50%`, lower `Confidence` by 1 (minimum 1) and write `Calibration: <Type> X/Y, Confidence -1` in the `Score` line.
- **Measured-loss filter (required before each proposal):** If `.agents/product-marketing.md -> ## Tested Learnings` records a `loss` for the same kind of change on the same page type, do not propose that change again without new evidence. Use the `Supersedes` evidence rule: explain the new evidence in plain words in `## Problem & Evidence` (put IDs and file paths in `## Builder Notes`). When a learning applies, add a plain `Learning applied: <what was learned>` note to `## Problem & Evidence`, and put the exact learning line and proposal id in `## Builder Notes`.
- **Forecast fields (required on every proposal):**
  - `Success Metric` (names the `Goal Metric` and how it is measured, from `PLAYBOOKS.md` Primary KPIs or leading signals; a leading signal needs a `Leads to:` sentence that says how it moves clicks or conversions), `Forecast` (direction and range, or `unknown`), `Baseline` (current value and source, or `no data`), `Measure After` (default `28 days` after publish), and blank `Published:`.
- **Pass C scope rule:** A proposal gets Pass C only when its finding names a visual or CRO root cause. Otherwise write `Pass C: none (<reason>)` in `## Builder Notes`.
- **Valid `Type` values (exact):**
  - `template-update` — Shared template, fragment, or design-system CSS update affecting multiple pages.
  - `tier1-page-optimize` — Tier 1 money-page optimization for **one keyword cluster** from `STRATEGY.md -> Keyword Universe` (no technical defects; Pass C scoped to visual/CRO root causes).
  - `tier2-page-refresh` — Tier 2 page refresh for **one keyword cluster** from `STRATEGY.md -> Keyword Universe` (no technical defects; Pass C scoped to visual/CRO root causes; also used for `Differentiate` cannibalization fixes with `Goal Metric: clicks`).
  - `new-page` — New page extending a blueprint in `.agents/growth-templates/BLUEPRINTS.md`: `landing-service`, `comparison`, `guide-aeo`, `alternatives`, `integration`, `use-case`, or `pricing` (its primary keyword must be unmapped in `STRATEGY.md -> ## Keyword Map`, or mapped only to a `create` row for this same proposed URL; refuse a keyword that is assigned to a different URL).
    - **Dossier freshness gate:** `comparison` and `alternatives` require a dated `.agents/competitors/<slug>.md` dossier **`<90` days old**. If missing or stale, do NOT draft copy—block on refreshing the dossier (`competitor-profiling` + `web-research-mcp`).
  - `tech-seo` — Site-wide or route-level technical SEO fix (H1 count, canonicals, meta, redirects, sitemap, JSON-LD, AI crawler `robots.txt`/crawlability, and `Merge + 301 redirect` / `Canonical tag` / `noindex` cannibalization fixes with `Goal Metric: clicks` per `.agents/growth-templates/STRATEGY.template.md -> ## SEO Targeting Reference`; load that section for each cannibalization or keyword-targeted proposal).
  - `cro-update` — One conversion change on one page or template (CTA, form, proof placement, pricing visibility, self-reported attribution field). **Pass B only, plus Pass C only if the change is visual.**
  - `off-site` — Owner action outside the site (review profiles, GBP, listicles, digital PR, links) per `PLAYBOOKS.md`. For `links`, write one proposal per target type (prospect list max 10, `Goal Metric: clicks` with `Leads to:` + target page; never paid links, link swaps, or link networks). **No `Scoped Files` (`N/A`); write `Owner steps:` instead; `Pass C: none (off-site)`. `growth-execute` never runs it.**
  - `tracker-task` — Team work that is not a site edit and not owner marketing (e.g., CRM change, sales script, team process). **Requires `- **Tracker Type:**` (an allowed tracker type), `- **Goal Metric:**`, `Owner steps:`, no `Scoped Files` (`N/A`), and `Pass C: none (tracker-task)`. Same lifecycle as `off-site` (`OWNER_DONE`); `growth-execute` never runs it.**
- **Worked example (MLC, bundled proposals split):**
  - 001 "One H1 and a canonical tag on every page" -> `001` H1 count (`template-update`) + `00x` canonical tag (`template-update`).
  - 002 "Contact email + legal-page descriptions" -> email fix (`Owner decision needed:`) + legal-page meta descriptions (`tech-seo`).
  - 003 "Home duplicate H1s + Utah County local signals" -> drop H1s (link `Depends on: 001`) + local-signals `tier1-page-optimize` for one cluster.

---

## Step 5: Output Contract (`proposals/NNN-<slug>.md`)

0. **Re-read before each proposal:** Re-read `STRATEGY.md -> Do-Not-Chase`, the Step 4 atomicity rule, open `proposals/*.md` (`DRAFT`, `APPROVED`, `SHIPPED_TEST`, `PUBLISHED`, `OWNER_DONE`), and `REJECTED` proposals for `Supersedes` checks.
1. Write each proposal to `proposals/NNN-<slug>.md` using `.agents/growth-templates/PROPOSAL.template.md` verbatim in section layout and Plain-Language Rules:
   - Header metadata (`- **Status:** DRAFT`, `Rejected Reason` (blank), `Project Tracker ID`, `AuditHelm Finding`, `Type`, `Tracker Type` for `tracker-task`, `Goal Metric` (`clicks` / `conversions` / `none`), `Target URL / Slug`, `Scoped Files` or `Owner steps:` for `off-site` / `tracker-task`, `Strategy Date` (`<STRATEGY.md -> Last Updated>`), `Source` (for `import`), `Target Keyword Cluster` (cluster name from `STRATEGY.md -> Keyword Universe`), `Primary Keyword` and `Secondary Keyword` (from `STRATEGY.md -> ## Keyword Map`), `Required Blueprint`, `Score`, `Success Metric`, `Forecast`, `Baseline`, `Measure After`, blank `Published:`, `Depends on`, `Supersedes`, `Reverts`, `Owner decision needed`).
   - `## Summary` (3–5 short plain sentences), `## Problem & Evidence` (plain prose with units; `Learning applied:` when applicable), `## Proposed Change` (plain bullets), `## Impact & Verification Plan`, `## Approval Notes`, `## Verification Receipt`, empty `## Measurement`, and `## Builder Notes` (Pass A / Pass B / Pass C or `Pass C: none (<reason>)`, `Brief: required` for copy-changing keyword proposals — `new-page`, `tier1-page-optimize`, and `tier2-page-refresh` with copy changes; omit for Pass A-only `snippets` —, tool names, file paths, IDs, raw data, screenshot paths).
   - **Pre-save check:** Before you save each proposal, check `## Summary` and `## Problem & Evidence` for file paths, `audithelm_` tool names, internal IDs, and undefined acronyms, and move or rewrite them cleanly.
   - **Regenerate `proposals/README.md`:** After writing proposals, regenerate `proposals/README.md` with top line `Generated by pal-growth. Do not edit by hand.` and columns `ID | Title | Status | Type | Goal Metric | Score | Depends on | Link`.
2. **Reply order (fixed).** After writing all proposals, reply in this order:
   1. The **Score-sorted index** (ID, Score, Goal Metric, Title, Type, Target URL/Cluster, Scope Impact, File Link). List every `Goal Metric: none` row last, each with the note `does not move clicks or conversions`.
   2. The findings line directly after the index: `AuditHelm findings: K kept, S skipped (<n> information / <n> no current result / <n> duplicate / <n> false positive / <n> investigate)` (report `0 kept, 0 skipped` when the scope did not scan findings).
   3. Any open `DRAFT` or `APPROVED` proposals marked `- **Stale:**`, with their plain-language stale reasons (or `Stale proposals: none`).
   4. The list of `Owner decision needed` questions, each with its proposal ID (or `none`).
   5. The approval reminder: review `DRAFT` proposals, flip desired on-site proposals to `- **Status:** APPROVED` before `growth-execute`, and act on approved `off-site` and `tracker-task` proposals, then set `OWNER_DONE` and `Published:` to the finish date. Never ask an owner question before the index is shown.
3. **Due reminder (read-only).** At the end, list proposals that are due for measurement. A proposal is due when it is `PUBLISHED` or `OWNER_DONE` and `today >= Published: + Measure After`, or when its `## Measurement` has `Next Check:` on or before today. Reply `N proposals due for measurement: <ids>. Run /growth-measure.` (or `0 proposals due for measurement.`). Never measure or change a proposal.
