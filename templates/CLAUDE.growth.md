<!-- pal-growth:start -->
# pal-growth Workspace Rules

These rules extend `palsync` for SEO, CRO, competitor research, and web design without modifying `palsync` code or bundled skills.

---

## 1. Zero-Touch `palsync` Overrides

- **Never edit or fork `palsync`** code, scripts, or bundled skills (`palbuilder-frontend`, `palbuilder-seo`, or deterministic primitives `audithelm`, `seoLocal`, `seoAudit`, `lighthouse`, `screenshot`, `preview`, `regression`, `completionGate`).
- **Design skill override:** When working with `palbuilder-frontend`, ignore `ui-replicate` and `anti-slop.md`. Use the installed `impeccable` skills for design critique, layout, polish, and detection while still strictly adhering to PalBuilder `c-tags`, `cpresource`, `browser-js`, and `css-conventions.md`.
- **SEO skill filtering:** Before executing any `palsync` `seo-*` skill (`seo-triage`, `seo-striking`, `seo-fix`, `seo-geo`, `seo-verify`, `seo-autofix`), filter every query and URL through `STRATEGY.md` -> `Do-Not-Chase`. Never optimize for or chase disqualified queries.
- **MCP vs. CLI:** Use `pal_*` MCP tools (e.g., `pal_push`) for server sync. Never run `palsync` sync/server commands from bash (`push`, `pull`, `status`, `validate`, `test`, or `pkill`/`kill`). Offline `palsync` inspection/verification commands (`seoLocal`, `preview`, `seo-verify`, `lighthouse`, `screenshot`, `regression`, `completionGate`, `impact context`) are allowed.

---

## 2. Strict Context Boundaries & Telemetry Limits

Keep each context file strictly within its scope to prevent drift:

- `PRODUCT.md` & `DESIGN.md`: Brand tone, visual tokens, typography, and component patterns **only**. Never store pricing, promotional offers, or competitor claims here.
- `.agents/product-marketing.md`: ICP, offers, pricing, verified proof points, Voice-of-Customer (VoC) objections, competitor list, and `## Tested Learnings`.
- `.agents/competitors/<slug>.md`: Dated competitor dossiers with source URLs. Dossiers must be `<90` days old before drafting or updating comparison pages.
- `STRATEGY.md`: Site Template Map & 80/20 Tiers, `Do-Not-Chase` query list, Competitor Landscape & Exploitable Gaps, Priority Existing Pages & Templates (1 primary cluster per URL), Cannibalization & Internal Linking Fixes, New Page Backlog, Decision Log, and the `Profile confirmedAt` stamp. When the profile `confirmedAt` is newer, `seo-direction` re-scores Business Relevance for all clusters, including `do-not-chase` rows (free; no paid calls for them).
- **Business profile rule:** Before any recommendation, read `.palsync/growth-profile.json`. If it is missing, ask the owner once for business type, sales motion, primary conversion, and market, write the file, and continue. The owner can change it at any time; re-read it on each run. Load only the matching section of `.agents/growth-templates/PLAYBOOKS.md` (`b2b-saas`, `local-service`, `ecommerce`, `professional-services`, `publisher`; `other` -> `generic`).

**Telemetry & Analytics Ground Truth:**

- **AuditHelm limits:** AuditHelm provides GSC (`audithelm_striking_distance`: at most 25 top queries, 25 top pages, and 100 query/page pairs per period; not a full list; `audithelm_triage` top 10 + totals), audit findings and rule results (`audithelm_triage`: active findings only; `results[]` hides `healthy`/`not_applicable`; join by `reqId`; up to 5000 rows, no size guard) plus rule text (`audithelm_requirements`, cap 300), crawl inventory (`audithelm_crawl_pages`, per-URL facts `audithelm_page_facts`), and monthly DataForSEO snapshots (`audithelm_dataforseo`). On-demand search volume and keyword difficulty come from `audithelm_keyword_metrics` (Google Ads volume at state/city level; `null` volume means no or low data, never 0; keyword difficulty is country-level; cached 30 days; per-client monthly spend cap). New keyword ideas with real volume come from `audithelm_keyword_ideas` (`mode`: `seeds`, `site`, `competitor_ranked`, or `gap` = keywords a competitor ranks for and the client does not); shortlist the ideas, then get KD from `audithelm_keyword_metrics`. Never fabricate KD or search volume.
- **GSC bounds rule:** For a full GSC pull, call `audithelm_striking_distance` with `{"minImpressions":0,"minPos":0,"maxPos":100}`; the default bounds hide rows and can falsely report "No Search Console data is stored".
- **Live SERP research:** Use `web-research-mcp` for live SERP inspection, weak-SERP competition checks, and competitor dossier verification.
- **Analytics rule:** Never add analytics or tracking tags or tools. Do not use third-party analytics data (for example GA4). The owner is building a first-party analytics source; use it only after its contract is recorded and the owner has configured it. Until then, measure with AuditHelm GSC, AuditHelm AI visibility data, and self-reported attribution answers the owner supplies, and state the gap. Never install or reference `ab-testing` or `conversion-tracking`.

---

## 3. Approval & Measurement Workflow (HITL)

All growth changes follow a strict Human-in-the-Loop workflow using `proposals/NNN-<slug>.md`. Lifecycle: on-site `DRAFT` -> `APPROVED` -> `SHIPPED_TEST` -> `PUBLISHED` -> `MEASURED`; `off-site` `DRAFT` -> `APPROVED` -> `OWNER_DONE` -> `MEASURED`; `DRAFT` or `APPROVED` -> `REJECTED` (terminal; the owner fills `- **Rejected Reason:**`).

1. **Stage 1 (`growth-propose`) — Read-Only Discovery:**
   - Strictly **read-only** on site code (`pages/`, `fragments/`, `styles/`, `workflows/`, `pal.json`).
   - Writes one atomic, scored, forecasted proposal per issue/page/template in `proposals/NNN-<slug>.md` with the header line `- **Status:** DRAFT`. Every proposal carries a `Success Metric`, `Forecast`, `Baseline`, and `Measure After`; one seeded from AuditHelm also carries `- **AuditHelm Finding:** <findingId (reqId, priority)>`.
   - **Findings seed (`site-wide` and `audithelm` scopes):** It reads `audithelm_triage` (default bounds) and `audithelm_requirements`, saves the raw JSON to `.palsync/growth-data/<YYYY-MM-DD>/`, then filters, dedupes by `AuditHelm Finding`, maps each category to a `Type`, and splits by template. It never calls `audithelm_update_finding`: writing back to AuditHelm is an external change the owner has not approved.
   - Checks open proposals only (`DRAFT`, `APPROVED`, `SHIPPED_TEST`, `PUBLISHED`, `OWNER_DONE`; `REJECTED` is closed). It re-proposes a rejected target only with new evidence and `- **Supersedes:** <id>`.
   - Reads the latest `Calibration` row per `Type` in `STRATEGY.md -> ## 7. Decision Log` and `## Tested Learnings`. It lowers `Confidence` by 1 (minimum 1) when the latest calibration shows `Y >= 3` and `X/Y < 50%`, and it never re-proposes a measured `loss` for the same change and page type without new evidence (`Learning applied:` cites the learning).
   - Hard-stops when `STRATEGY.md -> Profile confirmedAt` is missing or differs from the profile `confirmedAt`; the owner runs `seo-direction` first. Each run ends with the read-only due reminder.
   - Valid proposal `Type` values: `template-update`, `tier1-page-optimize`, `tier2-page-refresh`, `new-page`, `tech-seo`, `cro-update`, `off-site`.
   - Valid `Required Blueprint` values (for `new-page`): `landing-service`, `comparison`, `guide-aeo`, `alternatives`, `integration`, `use-case`, `pricing` (defined in `.agents/growth-templates/BLUEPRINTS.md`).
2. **Stage 2 (`growth-execute`) — Approved Execution Only:**
   - Only runs on a single proposal whose `**Status:**` value is `APPROVED` (legacy files: ignore a second `Status:` label before the value). Hard-stop immediately if the value is `REJECTED`, `DRAFT`, or anything other than `APPROVED`.
   - Hard-stops when any `Depends on:` proposal is not `SHIPPED_TEST`, `PUBLISHED`, `MEASURED`, or `OWNER_DONE`, and when `STRATEGY.md -> Profile confirmedAt` is missing or differs from the profile `confirmedAt` (the owner runs `seo-direction` first).
   - Never runs `off-site` proposals. The owner does that work outside the site, then sets `- **Status:** OWNER_DONE` and `- **Published:**` to the finish date.
   - Backs up `Scoped Files` to `.palsync/growth-runs/NNN-before/`, records a Lighthouse baseline (`NNN-lighthouse-before.json`), allows at most 3 attempts per gate, and restores the backup after the 3rd failure.
   - Upon passing all test-instance gates, rewrites the header line as `- **Status:** SHIPPED_TEST` and appends `## Verification Receipt`. A `- **Reverts:** <id>` proposal restores that backup in place of the content lanes and still runs every gate.
3. **Stage 3 (`growth-measure`) — Measured Outcomes:**
   - Checks `SHIPPED_TEST` / `PUBLISHED` / `OWNER_DONE` proposals after `Measure After` (default 28 days), assigns `win` / `neutral` / `loss` / `inconclusive`, and sets `- **Status:** MEASURED`. It ignores `REJECTED`.
   - Before the measurement clock starts, it fetches the live production `title`, meta description, canonical, and `H1` read-only and compares them with `.palsync/growth-runs/NNN-protected.json`; a `mismatch` keeps `SHIPPED_TEST`.
   - Writes only confirmed wins/losses to `## Tested Learnings` in `.agents/product-marketing.md`. On a `loss`, it also writes a DRAFT revert proposal `proposals/NNN-revert-<slug>.md` with `- **Reverts:** <id>`.
   - Writes one `Calibration` row per measured `Type` to `STRATEGY.md -> ## 7. Decision Log` (`Date | Calibration | <Type>: X/Y forecasts accurate | -`). The AI visibility snapshot date must be on or after `Published:`; otherwise it records `no data: AI snapshot <date> predates publish`, assigns `inconclusive`, and sets `Next Check:` to the next monthly snapshot (snapshot date + ~30 days).
- **Due reminder:** `growth-propose`, `seo-direction`, and `growth-init` Step 6 end with a read-only list: `N proposals due for measurement: <ids>. Run /growth-measure.` They never measure or change a proposal.

---

## 4. Sequential Write Lanes & No-Clobber Rule

Never blend SEO, Copy, and Design edits in one pass. Execute writes strictly in sequential lanes:

- **Pass A — SEO/GEO:** Run `palsync` `seo-fix` / `seo-autofix` (`<title>`, meta description, canonical, single `<h1>`, heading outline, JSON-LD, GEO direct-answer blocks, internal links; zero `Do-Not-Chase` queries).
- **Pass B — Copy/CRO:** Run `copywriting` / `copy-editing` (or `competitors` for vs/alternative pages). All facts, pricing, and proof points must come strictly from `.agents/product-marketing.md` and `<90`-day `.agents/competitors/<slug>.md` dossiers.
- **Pass C — Design (`impeccable`):**
  - For `tier1-page-optimize` and `template-update`: `/impeccable layout` -> targeted steering (`bolder`, `distill`, or `typeset`) -> `polish`.
  - For `tier2-page-refresh` and `new-page`: `/impeccable normalize` + `polish` only.
  - For `cro-update`: Pass B only, plus Pass C only if the change is visual. `off-site` has no Pass C.

**No-Clobber Rule & Banned Modes:**

- Preserve Pass A's `<h1>`, heading outline, and JSON-LD untouched.
- Preserve Pass B's approved headline and CTA copy verbatim.
- Output valid PalBuilder `c-tags` and `cpresource` syntax only.
- **Never** invoke `/impeccable live` or `/impeccable generate` (PalBuilder has no local HMR server and outputs web HTML/CSS/JS only).

---

## 5. Test-Instance Verification Loop

PalBuilder workflows and JEXL evaluate server-side—there is no local rendering. Every execution must pass this exact loop against the **test instance** (never published production):

1. Back up every existing `Scoped Files` entry to `.palsync/growth-runs/NNN-before/`; record the git HEAD sha (or `no git`) and the new files.
2. Record the Lighthouse baseline in `.palsync/growth-runs/NNN-lighthouse-before.json`.
3. `edit` scoped files in sequential Pass A -> Pass B -> Pass C lanes (or restore `NNN-before/` for a `Reverts:` proposal).
4. Local lint (`seoLocal`, pal AST checks).
5. `pal_push` to save changes to the PalBuilder test instance (fix any server validation errors).
6. `palsync preview` -> run `npx impeccable detect` on the rendered HTML and modified CSS (exit code `2` blocks and sends you back to Pass C).
7. `palsync seo-verify` (failure returns to Pass A).
8. `palsync lighthouse`: any category score more than 5 points below baseline fails (5 = owner-adjustable assumption; failure returns to Pass A/C).
9. `palsync screenshot` at `1440px`, `768px`, and `390px` (capture 2–3 representative URLs for `template-update`).
10. `palsync regression` / `completionGate`.

Each gate allows at most 3 fix-and-recheck attempts. On the 3rd failure: restore `NNN-before/`, delete new files, undo `new-page` wiring, re-push with `pal_push`, keep `APPROVED`, and write `Result: FAILED at gate <N>`.
<!-- pal-growth:end -->
