# Proposal NNN: `<Concise Title>`

<!-- Status field: write only the value. Lifecycle: DRAFT -> APPROVED -> SHIPPED_TEST -> PUBLISHED -> MEASURED (off-site: DRAFT -> APPROVED -> OWNER_DONE -> MEASURED); DRAFT or APPROVED -> REJECTED (terminal, set by the owner with Rejected Reason). For off-site, Published holds the date the owner finished the Owner steps (YYYY-MM-DD). growth-propose sets Supersedes; growth-measure sets Reverts. -->
- **Status:** DRAFT
- **Rejected Reason:** `<set with REJECTED: why the owner rejected it; otherwise blank>`
- **Project Tracker ID:** `<TBD or CRM-123>`
- **AuditHelm Finding:** `<none | findingId (reqId, priority)>`
- **Type:** `<template-update | tier1-page-optimize | tier2-page-refresh | new-page | tech-seo | cro-update | off-site>`
- **Goal Metric:** `<clicks | conversions | none>` (`none` only when the change moves neither number: it sets Impact 1 and lists the proposal last in the index)
- **Target URL / Slug:** `<e.g., /services/contract-review or template:service or off-site:g2>`
- **Scoped Files:** `<e.g., pages/contract-review.html, fragments/hero.html, workflows/web-workflow.js, pal.json, sitemap.xml — or N/A for off-site>`
- **Owner steps:** `<off-site only: numbered owner actions outside the site; omit for on-site proposals>`
- **Target Keyword Cluster:** `<one cluster name from STRATEGY.md -> Keyword Universe>` (total volume: `<sum or "no data">`) — **Do-Not-Chase Check:** Verified NOT in `STRATEGY.md -> Do-Not-Chase` (Business Relevance: `<score>/100`)
- **Required Blueprint:** `<landing-service | comparison | guide-aeo | alternatives | integration | use-case | pricing | N/A (existing template/page)>`
- **Score:** `<Score = Impact × Confidence ÷ Effort | Impact: <1-5>, Confidence: <1-5>, Effort: <1-5> | Impact basis: GSC: impressions × (site CTR at target position − current CTR) OR playbook priority>`
- **Success Metric:** `<names the Goal Metric and how it is measured, from PLAYBOOKS.md Primary KPIs. A leading signal (rank, impressions, links, AI citations) needs a Leads to: sentence that says how it moves clicks or conversions>`
- **Forecast:** `<direction and range, or "unknown">`
- **Baseline:** `<current value and source, or "no data">`
- **Measure After:** `<28 days after publish (default)>`
- **Published:**
- **Depends on:** `<none | proposal ids, e.g. 001>`
- **Supersedes:** `<none | REJECTED proposal id this replaces, with new evidence>`
- **Reverts:** `<none | proposal id this restores from .palsync/growth-runs/<id>-before/ (growth-measure writes it on loss)>`
- **Owner decision needed:** `<none | the question the owner must answer before approval>`

---

## Problem & Evidence (Copy to Project Tracker)

- **AuditHelm Data:**
  - GSC (`audithelm_striking_distance`) / Crawl (`audithelm_crawl_pages`) / Monthly DataForSEO Snapshot (`audithelm_dataforseo`): `<exact observed metrics, dates, and URLs — never fabricate KD or volume>`
  - Keyword volume/KD (`audithelm_keyword_metrics`, via `STRATEGY.md -> Keyword Universe`): `<volume / KD, fetch date, location — or "no data">`
- **CRO / Visual Finding:**
  - Baseline `palsync screenshot` (`1440px`, `768px`, `390px`) & read-only `/impeccable critique` + `/impeccable audit` + `cro` findings: `<specific friction, layout, or hierarchy issues>`
  - Required for `tier1-page-optimize`, `tier2-page-refresh`, `new-page`, and visual `cro-update` / `template-update`. For `tech-seo`, `off-site`, or non-visual updates, write `N/A: <reason>`. Never write "Not assessed" with no reason.
  - Context alignment with `.agents/product-marketing.md` (ICP, proof points, VoC objections) and `DESIGN.md` tokens.
- **SERP / Competitor Evidence:**
  - Live `web-research-mcp` SERP inspection & Weak-SERP signal: `<source URLs and observed SERP format>`
  - Competitor dossier reference (required `<90` days old for `comparison` and `alternatives` pages): `<.agents/competitors/<slug>.md, Dossier Date: YYYY-MM-DD>`
- **Learning applied:** `<optional: the measured Tested Learnings loss this proposal cites or avoids, with its proposal id; omit when none applies>`

---

## Proposed Change (Copy to Project Tracker)

> **Execution Lane Contract:** `growth-execute` applies on-site changes strictly sequentially (**Pass A -> Pass B -> Pass C**) with the **No-Clobber Rule** (never overwrite Pass A `<h1>`/JSON-LD or Pass B approved headline/CTA copy). `growth-execute` never runs `off-site` proposals.

- **Pass A (SEO/GEO — `seo-fix` / `seo-autofix`):**
  - `<Title tag, meta description, canonical, single <h1>, H2/H3 outline, JSON-LD (FAQPage / Article), 40–60 word GEO answer block, 2–3 contextual internal links, or AI crawler robots.txt fix; N/A for cro-update/off-site>`
- **Pass B (Copy/CRO — `copywriting` / `copy-editing` / `competitors`):**
  - `<Headline, subhead, value props, VoC objection handling, proof points, form/attribution field, and CTA updates strictly grounded in .agents/product-marketing.md and <90d competitor dossiers>`
- **Pass C (Design — `impeccable`):**
  - `<Mode: layout + steering + polish (Tier 1 / template) OR normalize + polish (Tier 2 / new-page / visual cro-update) OR none (<reason>) when no visual or CRO root cause exists; token/spacing/component alignment with DESIGN.md and PalBuilder c-tags / cpresource; NO /impeccable live or generate>`

---

## Impact & Verification Plan

- **Affected Pages (`palsync impact context`):** `<List all routes/pages impacted if modifying a shared fragment, template, or global CSS; single URL; or N/A (off-site)>`
- **Test-Instance Verification Gates (No Local Rendering):**
  1. Local lint (`seoLocal`, pal AST checks).
  2. `pal_push` to PalBuilder **test instance** (never prod).
  3. `palsync preview` + `npx impeccable detect` on rendered HTML and modified CSS (exit code `2` blocks).
  4. `palsync seo-verify`.
  5. `palsync lighthouse`.
  6. `palsync screenshot` at `1440px`, `768px`, and `390px` (2–3 sample URLs for `template-update`).
  7. `palsync regression` / `completionGate`.

---

## Approval Notes

- **Reviewer Feedback:** `<Leave blank until human review; to authorize growth-execute, change the header Status value to APPROVED>`

---

## Verification Receipt

*(Filled automatically by `growth-execute` after it sets the header to `- **Status:** SHIPPED_TEST`.)*

- **Executed At:** `<YYYY-MM-DD>`
- **Backup:** `<.palsync/growth-runs/NNN-before/, git HEAD sha or "no git", new files>`
- **Modified Files:** `<List of files modified or created>`
- **Lighthouse Baseline:** `<baseline URL; before scores from .palsync/growth-runs/NNN-lighthouse-before.json>`
- **Gate Results:**
  - `seoLocal` / Pal AST: `<PASS/FAIL>`
  - `pal_push` (test instance): `<PASS/FAIL + instance ID>`
  - `npx impeccable detect`: `<PASS (exit 0)>`
  - `palsync seo-verify`: `<PASS/FAIL>`
  - `palsync lighthouse`: `<before -> after scores; a drop >5 points fails>`
  - `palsync regression` / `completionGate`: `<PASS/FAIL>`
- **Screenshot Paths (`1440px`, `768px`, `390px`):** `<paths>`
- **Baseline Snapshot:** `<date, target URL GSC rows or "no data", AuditHelm GSC period dates>`
- **Result:** `<PASS | FAILED at gate <N>: <exact error>>`
- **Writeback:** `STRATEGY.md -> Decision Log` updated (`YES/NO`).

---

## Measurement

- **Production Check:** `match | mismatch (<fields>) | not checked (<exact error>)`
- **AuditHelm finding:** `resolved | still active (<status>)` (context only; never the verdict metric unless the `Success Metric` says so)

---

## Revert Execution (reference for `growth-execute`; not part of a proposal)

Use this only when the proposal header has `- **Reverts:** <id>`. `growth-measure` writes such a proposal as `DRAFT` after a `loss`.

1. Restore every `Scoped Files` entry from `.palsync/growth-runs/<id>-before/` in place of the Pass A/B/C content work. Restore only the files in `Scoped Files`.
2. For files that the original `Backup:` line lists as new, delete them and undo their `new-page` wiring.
3. Skip the `new-page` pre-pass and the content lanes. Still run the pre-change backup, the Lighthouse baseline, and every Step 2 gate.

---

## Revert Proposal Writing (reference for `growth-measure`; not part of a proposal)

Use this only on a measured `loss`.

1. Write `proposals/NNN-revert-<slug>.md` with the next sequential number and `- **Status:** DRAFT`. Set `- **Reverts:** <id>`, copy the original `- **Goal Metric:**`, keep the same `Type` and `Scoped Files`, set `Baseline` to the current post-change value and `Forecast` to the expected recovery (the return toward the pre-change baseline), and write `## Proposed Change` as: restore every `Scoped Files` entry from `.palsync/growth-runs/<id>-before/`.
2. Before you write it, run `git log --since=<Verification Receipt Executed At> -- <each Scoped File>`. List any later commits in `## Problem & Evidence` (ignore the commit that shipped `<id>` itself).
3. If any later commit exists, add `Owner decision needed: confirm the restore will not overwrite later work`. A blind restore would overwrite that work.
