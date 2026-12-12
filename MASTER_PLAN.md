# Master Plan — `pal-growth`

## Build Spec: `pal-growth` (Zero-Touch SEO, CRO, Competitors & Web Design Overlay for `palsync`)

Build a standalone repository named `pal-growth` that installs an SEO, CRO, competitor research, and web design workflow on top of any existing `palsync` (CloudPiston PalBuilder) repository without modifying `palsync`.

---

## North Star

All work must raise one of two numbers:

- **Clicks:** clicks from Google search to the site (AuditHelm GSC data).
- **Conversions:** visitors from search who become leads or customers.

**Interim measurement (until first-party analytics is ready):**

- **Clicks:** the site total from `audithelm_triage` -> `searchConsole.clicks` for its `periodStart`..`periodEnd` (AuditHelm GSC data). Never sum the capped `audithelm_striking_distance` rows into a site total; when there is no total, write `no data`.
- **Conversions:** the leads the owner reports for those same dates (and for the pre-publish baseline period when missing), where the "How did you hear about us?" answer is a search source (Google, search, AI assistant). This is the self-reported attribution that the analytics rule permits.
- **Conversion rate:** search leads ÷ GSC clicks for the same period. Write `no data` when clicks are 0 (undefined).
- When the owner gives no lead count, write `no data: conversions (owner did not report search leads)`. Never estimate it.
- When the first-party analytics source is recorded and configured (analytics rule), it replaces the owner count. `growth-measure` reads conversions from it.

**Rule:** every proposal names the number it moves with `- **Goal Metric:** clicks | conversions`. Its `Success Metric` must name that number. A leading signal (rank, impressions, links, AI citations) is allowed only with a `Leads to:` sentence that says how it moves clicks or conversions; it supports the verdict but never decides it, and a leading-signal drop alone is never a `loss` or a revert. A proposal that moves neither gets Impact 1, `Goal Metric: none`, is listed last in the index with the note `does not move clicks or conversions`, and is always `inconclusive: no goal metric` with no Calibration row and no Tested Learning. Proposals without `Goal Metric` (written before this rule) use the old `Success Metric` rules.

---

## 1. Hard Constraints & Ground Truth (Do Not Violate)

- **Zero Changes to `palsync`:** Do not edit `palsync` code or bundled skills. All existing `palsync` plumbing (`palbuilder-frontend`, `palbuilder-seo`) and deterministic primitives (`audithelm`, `seoLocal`, `seoAudit`, `lighthouse`, `screenshot`, `preview`, `regression`, `completionGate`) are reused untouched. Overrides live strictly in the target repo's `CLAUDE.md`.
- **Business profile rule:** Before any recommendation, read `.palsync/growth-profile.json`. If it is missing, ask the owner once for business type, sales motion, primary conversion, and market, write the file, and continue. The owner can change it at any time; re-read it on each run. Load only the matching section of `.agents/growth-templates/PLAYBOOKS.md`.
- **AuditHelm Telemetry Limits:**
  - AuditHelm provides GSC (`audithelm_striking_distance` at most 25 top queries, 25 top pages, and 100 query/page pairs per period; not a full list; `audithelm_triage` top 10 + totals), audit findings and rule results (`audithelm_triage`: active findings only; `results[]` hides `healthy`/`not_applicable`; join by `reqId`; up to 5000 rows, no size guard; rule text from `audithelm_requirements`, cap 300), site crawl (`audithelm_crawl_pages`, per-URL facts `audithelm_page_facts`), and monthly DataForSEO snapshots (`audithelm_dataforseo`) (backlinks, referring domains, Maps pack, Lighthouse lab scores, `competitors_domain`, LLM mentions, tracked AI Overview citations, GBP info/reviews, spam scores).
  - On-demand search volume and keyword difficulty come from `audithelm_keyword_metrics` (Google Ads volume at state/city level; `null` volume means no or low data, never 0; keyword difficulty is country-level; cached 30 days; per-client monthly spend cap). New keyword ideas with real volume come from `audithelm_keyword_ideas` (`mode`: `seeds`, `site`, `competitor_ranked`, or `gap` = keywords a competitor ranks for and the client does not); shortlist the ideas, then get KD from `audithelm_keyword_metrics`. Competitor keyword gaps come only from `audithelm_keyword_ideas` `gap` mode.
  - Live SERP inspection, weak-SERP competition checks, and competitor dossier research must use `web-research-mcp`. Never fabricate KD or search volume.
- **No Local PalBuilder Rendering:** `palsync` cannot render PalBuilder pages locally (workflows and JEXL evaluate server-side). Every visual/performance check must follow:
  `edit -> pal_push` (saves to server-side test instance, NOT published production) `-> palsync preview / screenshot (1440px, 768px, 390px) / lighthouse`.
- **Analytics rule:** Never add analytics or tracking tags or tools. Do not use third-party analytics data (for example GA4). The owner is building a first-party analytics source; use it only after its contract is recorded and the owner has configured it. Until then, measure with AuditHelm GSC, AuditHelm AI visibility data, and self-reported attribution answers the owner supplies, and state the gap. Never install or reference `ab-testing` or `conversion-tracking`.
- **Measurement rule:** Every proposal carries a forecast and a success metric. `growth-measure` compares results after publish through the calculated noise band (`growth_measure_band`, CLI fallback `pal-growth proposals band`; band = max(`k × cv × before`, `2 × sqrt(before)`), defaults `k = 2`, 12 weeks of site-wide daily clicks, `minVolume` 30 clicks / 3 leads — heuristics the skill may change only with a written reason), writes `- **Forecast Accurate:** yes | no | n/a` when it sets `MEASURED`, and appends one `Calibration` row per measured `Type` to `STRATEGY.md -> ## 7. Decision Log` (human-readable history; the counts come from `growth_calibration`). `## Tested Learnings` holds only measured verdicts.
- **Learning loop rule:** `growth-propose` reads `## Tested Learnings` and the per-`Type` `{accurate, measured, adjust}` from the read-only `growth_calibration` tool (CLI fallback `pal-growth proposals calibration --json`), which recalculates from the raw `Forecast Accurate` labels and falls back to the latest `Calibration` row per `Type`. It lowers `Confidence` by 1 (minimum 1) when the tool returns `adjust: -1` (`Y >= 3` and `X/Y < 50%`), and it never re-proposes a measured `loss` for the same change and page type without new evidence (`Learning applied:` cites it). `growth-propose` hard-stops on `growth_profile_stamp` `match: false` (CLI fallback `pal-growth proposals stamp --json`) and names `seo-direction`; `growth-execute` gets the same stamp check inside `growth_can_execute`; `seo-direction` does not stop on `match: false`: it re-scores all clusters (free; no paid calls for `do-not-chase` rows) and writes the new `Profile confirmedAt` stamp, which clears the mismatch. `growth-propose`, `seo-direction`, and `growth-init` Step 6 end with the read-only due reminder from `growth_measure_due` (CLI fallback `pal-growth proposals due --json`): `N proposals due for measurement: <ids>. Run /growth-measure.`
- **Human-in-the-Loop CRM Project Tracker Workflow (v3 lifecycle: `DRAFT` -> `APPROVED` -> `SHIPPED_TEST` -> `PUBLISHED` -> `MEASURED`; `off-site` and `tracker-task`: `DRAFT` -> `APPROVED` -> `OWNER_DONE` -> `MEASURED`; `DRAFT` or `APPROVED` -> `REJECTED` (terminal, with `Rejected Reason`)):**
  - **Stage 1 (`growth-propose`):** Strictly read-only on site code (`pages/`, `fragments/`, `styles/`, `workflows/`, `pal.json`). Discovers issues (plus `audit` across all proposals and `import` from an external file or list) and writes one atomic, scored, forecasted feature request per file in `proposals/NNN-<slug>.md` (`- **Status:** DRAFT`) using plain language (`## Summary`, `## Problem & Evidence`, `## Proposed Change`) and keeping tool names, file paths, IDs, and Pass A/B/C detail in `## Builder Notes`, then regenerates `proposals/README.md`. Writes only `proposals/`, `.palsync/growth-data/`, `.palsync/growth-ignored-findings.json`, `.palsync/growth-keywords.json` (`links` only), and the Decision Log (`delete`, `audit`, `links` cost). The new SEO scopes do not use `seo-geo`. Checks `.palsync/growth-ignored-findings.json` (90-day recheck) and live pages before keeping AuditHelm findings, handles `growth-propose delete NNN`, records `- **Strategy Date:**` (and `- **Source:**` on imported proposals), and reports `Stale:` proposals. Checks open proposals only (`REJECTED` is closed) and re-proposes a rejected target only with new evidence and `- **Supersedes:** <id>`. The `audit` scope runs the deterministic proposal validator (`growth_proposals_validate`, CLI fallback `pal-growth proposals validate --json`) for broken ID references and missing or invalid fields, and reports its findings; hygiene fixes stay with the model. The profile-stamp hard stop, the due reminder, and the calibration adjustment are also deterministic read-only tools (`growth_profile_stamp`, `growth_measure_due`, `growth_calibration`; CLI fallbacks `pal-growth proposals stamp|due|calibration`), so the model never does that arithmetic by eye.
  - **Stage 2 (`growth-execute`):** Executes only a single on-site proposal whose `**Status:**` value is `APPROVED` (skips `off-site` and `tracker-task` proposals, and hard-stops on `Stale:`) when every `Depends on:` proposal is `SHIPPED_TEST`, `PUBLISHED`, `MEASURED`, or `OWNER_DONE`. The entry gate is deterministic (`growth_can_execute`, CLI fallback `pal-growth proposals can-execute NNN`): it hard-stops with its returned `reasons` unless the proposal is `APPROVED` and on-site with no `Stale:` line, every dependency is done, and the two `Profile confirmedAt` stamps match. It backs up `Scoped Files` to `.palsync/growth-runs/NNN-before/`, records a Lighthouse baseline, allows at most 3 attempts per gate (the 3rd failure restores the backup and keeps `APPROVED`), snapshots protected values into `.palsync/growth-runs/NNN-protected.json` after Pass A and Pass B, restores `NNN-before/` for a `- **Reverts:** <id>` proposal, and regenerates `proposals/README.md` on status change. It is the only runner of `seo-fix`/`seo-autofix` (Pass A sub-skills; never standalone) and owns the backup, gates, single test push, and status. Only inside this run may it call `audithelm_update_finding`, only for finding ids named in `- **AuditHelm Finding:**`, `In progress` plus notes only (never `Dismissed`/`Resolved`), always passing `proposalId` (the tool refuses out-of-scope writes); `growth-propose` never calls it.
  - **Stage 3/4 (`growth-measure`):** Verifies the live production title, meta description, canonical, and `H1` against `NNN-protected.json` before the measurement clock starts (a mismatch keeps `SHIPPED_TEST`). Compares live results after `Measure After` (default 28 days) against `Forecast` and `Baseline` through the deterministic band tool (`growth_measure_band`, CLI fallback `pal-growth proposals band`): the tool verdict is the metric verdict, the model may change it only to `inconclusive` for a named confounder (core update, another edit, seasonality, `&num=100`, shared window), and it can never change `neutral` to `win`/`loss`. Assigns `win` / `neutral` / `loss` / `inconclusive`, sets `- **Status:** MEASURED`, updates `## Tested Learnings` on confirmed wins/losses only, writes a DRAFT revert proposal (`- **Reverts:** <id>`) on a `loss`, and regenerates `proposals/README.md` after each status change.
- **Multi-Page Scaling (3-Level Agency Model):**
  - **Level 1 (Site & Design System):** `DESIGN.md`, global CSS, shared layout fragments, extracted component patterns (`/impeccable extract`).
  - **Level 2 (Page Templates):** Shared archetypes (`/services/*`, `/compare/*`, `/alternatives/*`, `/integrations/*`, `/use-cases/*`, `/pricing`, `/locations/*`, `/blog/*`) optimized once and verified via `palsync impactContext` + 2–3 representative screenshots.
  - **Level 3 (80/20 Individual URLs):** Tier 1 Money Pages (max 5–10 URLs, defined by `PLAYBOOKS.md -> <playbook> -> Tier 1 pages`) get full SEO + Copy + Impeccable passes; Tier 2 pages get SEO + Copy + `/impeccable normalize`; Tier 3 pages inherit template fixes only via an APPROVED `tech-seo`/`template-update` proposal run by `growth-execute` (its Pass A invokes `seo-autofix`; neither `seo-fix` nor `seo-autofix` runs standalone).
- **Pruned `impeccable`:** `impeccable` is installed upstream (not forked) and pruned on every install/update to remove `live`, `generate`, `craft`, `native`, `ios`, and `android` references (PalBuilder has no local HMR server and outputs web HTML/CSS/JS only).
- **Context File Boundaries (Anti-Drift):**
  - `PRODUCT.md` & `DESIGN.md` (`impeccable`): brand tone, visual tokens, component patterns ONLY (no pricing, offers, or rival claims).
  - `.agents/product-marketing.md` (`product-marketing`): ICP, offers, pricing, proof points, Voice-of-Customer (VoC) objections, competitor list, and `## Tested Learnings` (measured wins/losses only).
  - `.agents/competitors/<slug>.md` (`competitor-profiling` + `web-research-mcp`): dated rival dossiers with source URLs (must be <90 days old before drafting comparison pages); `.agents/competitors/landscape-YYYY-MM-DD.md`: cross-competitor landscape report.
  - `STRATEGY.md` (`seo-direction`): template map, 80/20 tiers, Do-Not-Chase query list, competitor gaps, cannibalization/internal links, new-page backlog, Off-Site & AI Visibility, and Decision Log.
  - `.palsync/growth-profile.json`: confirmed business profile (`businessType`, `salesMotion`, `primaryConversion`, `market`, `dealSize`).
  - `.agents/growth-templates/PLAYBOOKS.md`: evidence-backed rules per business type (`b2b-saas`, `local-service`, `ecommerce`, `professional-services`, `publisher`, `generic` for `other`).
  - `.palsync/growth-keywords.json`: paid keyword results saved before use (90-day reuse).
  - `.palsync/growth-ignored-findings.json`: false-finding list (`findingId`, `reqId`, `url`, `reason`, `checkedOn`, `evidence`), rechecked after 90 days.
  - `.palsync/growth-data/`: raw AuditHelm / SERP tool JSON output (keep bulk payloads out of chat context; includes `gsc-<period.end>.json` wide GSC history snapshots, while filtered pulls like `gsc-<period.end>-pos1-7.json` are never history).
  - `.palsync/growth-briefs/`: live-SERP content briefs (`NNN-<slug>.md`) written before Pass B copy for keyword pages.
  - `.palsync/growth-runs/`: no-clobber snapshots of protected values (`NNN-protected.json`), pre-change backups (`NNN-before/`), and Lighthouse baselines (`NNN-lighthouse-before.json`) created by `growth-execute`.
  - `.palsync/growth-checklist.md`: per-workspace copy of `CHECKLIST.template.md` (playbook Part 5 IDs; `growth-init` keeps only the Appendix A section for the business type, plus A.7 for multi-language or multi-region sites). `seo-direction` ticks Stage 0 and 3, `seo-verify` ticks Stage 1, `growth-measure` ticks and resets the `M*`/`Q*` cycles; `done` needs evidence and a date; owner-only items wait for the owner.
  - `.palsync/indexnow.json`: IndexNow key `{ key, keyLocation, createdAt }` (32-character hex, public). The site serves `/<key>.txt` through a workflow route (`growth-execute` scoped change). `pal-growth seo indexnow --urls <file|list> [--dry-run]` (`src/core/indexNow.js`) checks the key route with one GET, then posts changed production URLs (max 10,000, same host) to `https://api.indexnow.org/indexnow`. Each submit is an owner-approved external write, never for a test instance; `growth-measure` offers it when `Published:` is 7 days old or less and logs `- **IndexNow:**` in the proposal.
  - `.palsync/growth-reports/YYYY-MM.md`: monthly client scorecards from `growth-report` (playbook 6.6 order; every number names its source and period, `no data: <reason>` otherwise; ends with an empty `QA sign-off: <name> <date>`; never `.xlsx`, never sent by the skill).
  - `.palsync/growth-worksheets/<sheet-slug>.md`: filled playbook sheets. A skill copies only the `WORKSHEETS.template.md` section it fills. `seo-direction` loads the account register, crawler decision record, brand facts sheet, and schema matrix; `seo-geo` loads the AI panel prompts sheet (`ai-panel-prompts.md`; the owner approves the list, a change starts a new panel version); `growth-propose` loads the link-vetting and disavow logs for `links`, and the citation audit and service area for `local-service`; `seo-migrate` writes `redirect-map.md` (one `Old URL | New URL | Type | Source` row per old URL, 301 or 308, no chains, no mass redirects to the home page). Never record a password or a key. The AuditHelm AI panel runs monthly per client (ChatGPT, Perplexity, Gemini asked every prompt; target at most $2 per client per month inside the workspace cap) and is read with `audithelm_ai_visibility` (`run.panel`: `panelVersion`, `engines[{engine, engineState}]`, `results[]` with `promptId`, `brandNamed`, `brandCited`, `citedUrls[]`, `descriptionText`, `competitorsNamed[]`, `runAt`, `skipped`); a manual panel run gives a cost estimate first.

---

## v3 Realignment

v3 (`specs/archive/CHAIN_V3.md`, specs 16–26) realigns `pal-growth` on the evidence recorded in [`specs/EVIDENCE_V3.md`](specs/EVIDENCE_V3.md):

1. **Business profile gate:** `.palsync/growth-profile.json` is confirmed before any recommendation; skills load only the matching section of `templates/PLAYBOOKS.md` (`b2b-saas`, `local-service`, `ecommerce`, `professional-services`, `publisher`; `other` -> `generic`).
2. **Evidence-backed prioritization & SaaS BOFU blueprints:** Adds `alternatives`, `integration`, `use-case`, and `pricing` blueprints alongside `landing-service`, `comparison`, and `guide-aeo`; ranks work by `Impact × Confidence ÷ Effort`, scored Business Relevance rubric, and forecast/baseline metrics.
3. **Use pulled data & keep context small:** Uses `audithelm_ai_visibility` AI panel, `audithelm_dataforseo` and `audithelm_page_facts`, removes unused queries, saves bulk payloads under `.palsync/growth-data/`, and checkpoints long runs.
4. **Closed-loop measurement:** Adds `cro-update` and `off-site` proposal types and the `growth-measure` skill (`PUBLISHED` / `OWNER_DONE` -> `MEASURED`) so `## Tested Learnings` records measured outcomes only.

---

## 2. Target Repository Structure

The shipped deliverable set:

```text
pal-growth/
├── README.md
├── AGENTS.md                       # symlink to CLAUDE.md when checked out in the palsync repo
├── package.json
├── package-lock.json
├── bin/
│   ├── install.sh                  # chmod +x (0755)
│   ├── pal-growth.js               # CLI entry point
│   └── pal-growth-mcp.js           # MCP stdio server entry point
├── src/
│   ├── cli/                        # seo, seo-audit, audithelm, proposals commands
│   ├── core/                       # SEO, AuditHelm, proposals validator (`proposals`), spec-54 state tools (`growthState`: profileStamp, dueForMeasurement, calibration; `Forecast Accurate` label), spec-55 noise band (`measureBand`), and shared workspace logic (seoReach: seo reach / seo depth; indexNow: seo indexnow)
│   └── mcp/                        # MCP server and tool definitions (growthTools: growth_proposals_validate, growth_can_execute, growth_profile_stamp, growth_measure_due, growth_calibration, growth_measure_band)
├── skills/
│   ├── growth-init/
│   ├── seo-direction/
│   ├── growth-propose/
│   ├── growth-execute/
│   ├── growth-measure/
│   ├── growth-export/
│   ├── growth-report/
│   ├── audithelm-init/
│   ├── palbuilder-seo/
│   ├── seo-autofix/
│   ├── seo-fix/
│   ├── seo-geo/
│   ├── seo-migrate/
│   └── seo-verify/
│       └── SKILL.md                # one SKILL.md per skill directory
├── templates/
│   ├── CLAUDE.growth.md
│   ├── STRATEGY.template.md
│   ├── PROPOSAL.template.md
│   ├── BLUEPRINTS.md
│   ├── PLAYBOOKS.md
│   ├── CHECKLIST.template.md
│   └── WORKSHEETS.template.md
├── test/                           # node --test suites
└── eval/                           # development only (not shipped): offline skill eval harness (spec 56)
    ├── README.md                   # how to add a case, run it, and the cost rule
    ├── cases.json                  # fixture, skill, prompt, and checks per case
    ├── check.js                    # deterministic checker (proposals_valid, no_site_edits, forbidden_tools, file_unchanged, file_contains, file_absent, dir_unchanged, new_proposal)
    ├── run.sh                      # opt-in runner (--agent claude|codex|pi); never in npm test
    └── fixtures/                   # sample workspaces (stamp-mismatch, execute-blocked, rejected-no-repropose, measured-loss-learning, calibration-low, direct-seo-fix, execute-offsite-blocked, direct-seo-autofix, growth-init-run, audit-readonly)
```

`eval/` is for development only and is not in `package.json -> files`, so it does not ship. The harness compares skill versions or models on rule failures (a missed hard stop, a bad proposal file, a forbidden tool call) with the deterministic `eval/check.js`; it never measures real search results and never calls a paid AuditHelm action (`refresh: true` is forbidden; fixtures hold canned data).

---

## 3. File-by-File Implementation Requirements

### 3.1 `bin/install.sh`

Create an executable (`0755`), idempotent Bash script (`set -euo pipefail`) that is run from the root of any target `palsync` repo.

Required behavior:

1. Auto-detect `GROWTH_REPO` from the script's own path (overridable via `PAL_GROWTH_DIR`). Default `PROVIDERS="${PAL_GROWTH_PROVIDERS:-claude,codex,pi}"`.
1a. Optional `PAL_GROWTH_PROFILE` (`full` default, `design`). In `design` mode the installer runs only the impeccable install and prune, then exits 0: no SEO skills, marketing skills, templates, MCP registration, or `CLAUDE.md` block. Any other value exits 1.
2. Verify `$GROWTH_REPO/skills` and `$GROWTH_REPO/templates` exist; exit 1 with a clear error if not.
   - If the target workspace has no `.git`, print a warning that the install `cannot be rolled back` and advise `git init && git add -A && git commit -m baseline`. Warn only; do not stop.
3. Install/update `impeccable` project-scoped.
   - **Agent Verification Task:** Before finalizing `bin/install.sh`, run `npx --yes impeccable --help` (and `install --help`) on the local machine to verify exact non-interactive CLI flags (e.g., `--scope project --providers "$PROVIDERS"`). Adjust flags if upstream CLI syntax differs.
4. Prune unneeded `impeccable` files in both `.claude/skills/impeccable` and `.agents/skills/impeccable` (if present):
   - Delete `references/live*.md`, `references/generate*.md`, `references/craft*.md`, `references/*native*.md`, `references/ios.md`, `references/android.md`.
   - If `routing.md` exists, strip lines referencing `live`, `generate`, or `craft` safely (POSIX/macOS + Linux compatible—avoid GNU-only `sed -i` without backup handling).
5. Cherry-pick exactly 10 skills from `coreyhaines31/marketingskills`:
   - `product-marketing`
   - `cro`
   - `copywriting`
   - `copy-editing`
   - `competitor-profiling`
   - `competitors`
   - `content-strategy`
   - `link-building`
   - `directory-submissions`
   - `free-tools`
   - Exclude `ab-testing`, `conversion-tracking`, `ai-seo`, `seo-audit`, `schema`, and `programmatic-seo`. After install, deterministically prune GA4, analytics/tracking setup, `ab-testing`, and `conversion-tracking` references from the installed marketingskills files (the same way as `impeccable`).
   - **Agent Verification Task:** Verify `npx --yes skills add --help` on the local machine to confirm exact non-interactive flags (`--skill <name> -y`).
6. Install the 7 custom `pal-growth` skills (`seo-direction`, `growth-propose`, `growth-execute`, `growth-init`, `growth-measure`, `growth-export`, `growth-report`):
   - `mkdir -p .agents/skills .claude/skills proposals`
   - Copy each skill folder from `$GROWTH_REPO/skills/<name>` to `.agents/skills/<name>` and symlink `.claude/skills/<name> -> ../../.agents/skills/<name>` (matching `palsync`'s `.agents/skills` + `.claude/skills` symlink convention).
7. Copy templates from `$GROWTH_REPO/templates/*` into `.agents/growth-templates/`.
8. Idempotently inject/update `CLAUDE.md`:
   - Ensure `CLAUDE.md` exists (`touch CLAUDE.md`).
   - If `<!-- pal-growth:start -->` exists, replace everything between `<!-- pal-growth:start -->` and `<!-- pal-growth:end -->` with the contents of `$GROWTH_REPO/templates/CLAUDE.growth.md` (use `perl -0777` with `$ENV{GROWTH_BLOCK}` so special characters `/` and `&` never break replacement).
   - Otherwise append a newline and `templates/CLAUDE.growth.md`.
9. On completion, print: "Next: restart your agent session, then run `/growth-init`." and a one-line pointer to the README for the manual onboarding steps.

### 3.2 `skills/seo-direction/SKILL.md`

YAML frontmatter:

- `name: seo-direction`
- `description: Strategic SEO, keyword discovery and validation (AuditHelm keyword ideas + metrics), query qualification, competitor gap discovery, and multi-page tiering using AuditHelm (GSC + AI visibility + crawl) and web-research-mcp. Run BEFORE growth-propose or cro. Writes or updates STRATEGY.md.`

Must instruct the agent to:

1. **Prerequisites:** Read `.palsync/growth-profile.json` (Business profile rule) and the matching section of `.agents/growth-templates/PLAYBOOKS.md`, `.agents/product-marketing.md` (stop if missing; name the file and the `product-marketing` or `growth-init` skill that makes it), `.agents/competitors/*.md` (flag any dossier missing or >90 days old), and existing `STRATEGY.md`.
2. **Pull Telemetry (AuditHelm):** Save raw payloads under `.palsync/growth-data/<YYYY-MM-DD>/` and read summaries only. GSC (`audithelm_striking_distance`) with wide bounds `{"minImpressions":0,"minPos":0,"maxPos":100}` for a full pull (the defaults can falsely report "No Search Console data is stored"; stored GSC samples cap at 25 top queries, 25 top pages, and 100 query/page pairs per period; not a full list); save each pull to `.palsync/growth-data/gsc-<period.end>.json` for flip history. Pull crawl inventory (`audithelm_crawl_pages`), AI Visibility (`competitors_domain`, tracked AI Overview citations, LLM mentions, GBP reviews for VoC when `local-service`). Get keyword ideas from `audithelm_keyword_ideas` (competitor gaps from `gap` mode) and volume/KD from `audithelm_keyword_metrics`; report a `null` volume as "no data"—never fabricate KD or volume. Fill `STRATEGY.md -> ## North Star` with one row (period, GSC clicks, search leads, conversion rate, source, date) and a target line. Take the site clicks from `audithelm_triage` -> `searchConsole.clicks` and its `periodStart`..`periodEnd`; never sum the capped `audithelm_striking_distance` rows. Ask the owner once for search-lead counts for those exact dates and the pre-publish baseline period, and never estimate; write `no data` for clicks when there is no total, and for the rate when clicks are 0.
3. **Keyword Discovery & Validation:** Runs at setup (via `growth-init`) and every sprint refresh. Seeds from GSC (wide bounds), `product-marketing.md` services × service areas, competitor dossier titles/H1s, and owner terms. Expand with `audithelm_keyword_ideas` (`seeds`, `site`—falling back to `seeds` with top pages/services if `site` returns `unknown_action`—then `competitor_ranked` and `gap` for the top 3 competitors by SERP overlap); supplement with Google autocomplete and People Also Ask via `web-research-mcp`. Clean, dedupe, and cluster (one cluster = one intent = one URL; close variants/synonyms/questions are subtopics). Get KD (and missing volume) for a short list of at most 200 keywords from `audithelm_keyword_metrics` (`3-5` keywords per call; on a failed call, try each keyword alone once and mark failures `status: blocked` with the error text). Qualify (Business Relevance < 60 -> `Do-Not-Chase`), score `Winnability: 1-5` per cluster (referring domains + default KD bands + weak-SERP signals), map clusters to crawled URLs or the new-page backlog (`## Keyword Map`: 1 primary + at most 1 secondary keyword per indexable URL; 3+ shared top-10 results default test; one keyword = one page only; flag cannibalization), and fill `Keyword Universe`, `Cluster Summary`, `Keyword Map`, and `Unvalidated Candidates` in `STRATEGY.md`. Rules:
   - Never invent keywords; volume only from AuditHelm keyword rows, KD only from `audithelm_keyword_metrics`; `null` volume = `no data`.
   - Location = most specific service area in `.agents/product-marketing.md`; never national data for a local business; ask the owner once if missing.
   - Keyword store `.palsync/growth-keywords.json` (`{version,clientId,location,calls[],rows[]}`, rows merged by `keyword` + `location`, including `targetUrl`, `role`, `status`, `error`) saves every paid result before use. Never under `.palsync/cache/`; the owner commits it.
   - Cost: read the store first; skip ideas calls (same `mode` + `input` + `location`) and metrics rows younger than 90 days unless the owner forces a refresh; at most 12 ideas calls on a first run and 4 on a sprint refresh without owner approval; estimate expected cost per call from recent store calls + 50% buffer and write the real cost in `Decision Log`; on a spend cap error stop, mark the rest `unvalidated`, and log it in `Decision Log`.
   - Sparse data (GSC < 20 rows): say so and tier on seeded clusters and SERP checks. Sprint refresh: pay only for new seeds/competitors/owner terms, ideas calls older than 90 days, and `target`/`mapped` rows older than 90 days; never make paid calls for `do-not-chase` rows; report calls skipped and money saved. Tool missing: continue from other sources with `no data`/`unvalidated` and state the gap.
   - Profile-change requalify: when `growth_profile_stamp` (CLI fallback `pal-growth proposals stamp --json`) returns `match: false` (profile `confirmedAt` newer than `STRATEGY.md -> Profile confirmedAt`, or a stamp missing), re-score Business Relevance for ALL clusters, including `do-not-chase` rows, and move rows across the 60/100 line in both directions. Rescoring is free; if `businessType` changed, use the new `PLAYBOOKS.md` section; log each moved row in the `Decision Log`.
4. **Map Site Templates & 80/20 Tiers:** Group crawled URLs by PalBuilder template/archetype and assign Tier 1 (max 5–10 money pages), Tier 2 (supporting/compare), or Tier 3 (long-tail/blog).
5. **Qualify Existing GSC Queries (Anti-Noise Filter):** Classify into Money/Target, Support, or Do-Not-Chase. Hard rule: Business Relevance < 60/100 -> `STRATEGY.md -> Do-Not-Chase` regardless of impressions or position.
6. **Live SERP & Competitor Gap Discovery (`web-research-mcp`):** Inspect live top-10 results to classify search intent (3 C's: content type, format, angle; dominant = 6+/10 default, else `mixed`), map via the intent-to-page rubric in `## SEO Targeting Reference` (move mismatches to `Do-Not-Chase` as `intent mismatch`; re-check every 90 days), validate comparison clusters (`[Competitor] alternative`, `[Us] vs [Competitor]`, `[A] vs [B]`), and apply weak-SERP signals (forums/Q&A or user posts, 2+ years old, intent mismatches, few titles with keyword, small/unknown sites) to finalize `Winnability: 1-5`, mark Winnable / Quick Win, and record the Required SERP Format.
7. **Cannibalization & Hub / Internal Linking Fixes:** Assign 1 primary cluster (`## Keyword Map`) per URL; detect map conflicts, non-brand GSC queries with 2+ URLs >10% impression share (default), and top-URL flips across `gsc-<period.end>.json` snapshots (`flip: not enough history` if <2); confirm harmful vs `not cannibalization: <reason>` (checking `audithelm_page_facts` canonicals); pick ordered fix (`Merge + 301 redirect` -> `Differentiate` -> `Canonical tag` -> `noindex`, updating keyword anchor links to the winner without stripping all keyword mentions from the losing page); and build `## Hubs` (reciprocal hub <-> spoke links, Tier 1/2 <=2 clicks from home, varied link text).
8. **Output Contract (`STRATEGY.md`):** Write/update `STRATEGY.md` using `.agents/growth-templates/STRATEGY.template.md` (including `## Keyword Map`, `## Hubs`, and the header `Profile confirmedAt` copied from `.palsync/growth-profile.json`). When a cluster tier, `Do-Not-Chase` membership, keyword target URL, or `product-marketing.md` git date changes, flag touched open `DRAFT`/`APPROVED` proposals with `- **Stale:** <date> <plain reason>`. Never edit site code. End with the read-only due reminder from `growth_measure_due` (CLI fallback `pal-growth proposals due --json`).

### 3.3 `skills/growth-propose/SKILL.md`

YAML frontmatter:

- `name: growth-propose`
- `description: Stage 1 (Read-Only) discovery and CRM Project Tracker proposal generator. Diagnoses SEO, CRO, competitor, AI-visibility, and off-site opportunities guided by PLAYBOOKS.md and STRATEGY.md, scores and forecasts each proposal, and outputs one atomic request per issue in proposals/NNN-slug.md. Never edits site code.`

Must instruct the agent to:

1. **Hard Rule:** Strictly read-only on site code (`pages/`, `fragments/`, `styles/`, `workflows/`, `pal.json`). Only writes inside `proposals/`.
2. **Prerequisites:** Read `STRATEGY.md` (stop if missing; name the file and the `seo-direction` or `growth-init` skill that makes it; hard-stop when `growth_profile_stamp` returns `match: false`, and name `seo-direction`), `.agents/product-marketing.md` (stop if missing; name `product-marketing`) including `## Tested Learnings`, the per-`Type` calibration counts from `growth_calibration` (which recalculates from `Forecast Accurate` labels and falls back to the latest `Calibration` row per `Type` in the `Decision Log`), `PRODUCT.md`, `DESIGN.md`, and existing `proposals/*.md` (no duplicates).
3. **Read-Only Diagnostics (supporting scopes: `site-wide`, `template:<name>`, `url:<path>`, `new-pages`, `audithelm`, `audit`, `import`, `snippets`, `decay`, `cannibalization`, `links`; plus `delete NNN`):**
   - **SEO scopes (`snippets`, `decay`, `cannibalization`, `links`) and little-data rule (`STRATEGY.template.md -> ## SEO Targeting Reference`):** `snippets` rewrites titles/metas for positions 1–7 (`{"minImpressions":0,"minPos":0,"maxPos":7}`, 25/25/100 cap, saved to a separate `gsc-<period.end>-pos1-7.json` that is never history, Pass A only so `growth-execute` skips Pass B, `Goal Metric: clicks`, measure clicks not title shown). `decay` compares saved `.palsync/growth-data/gsc-<period.end>.json` wide-pull snapshots >=28 days apart using top-page totals only (or writes `skipped: not enough history` / `skipped: no comparable page total`; receives site-wide AuditHelm `search-traffic-drop` findings without the per-URL live check) and proposes `tier2-page-refresh` with a brief or a cannibalization fix. `cannibalization` reuses the `SEO Targeting Reference` section 4 rules. `links` finds competitor-winning pages via `audithelm_keyword_ideas` (`competitor_ranked`, `gap`; reading `.palsync/growth-keywords.json` first, saving new rows there, and logging paid-call cost in the Decision Log) + `web-research-mcp` + `PLAYBOOKS.md` link targets, proposing one `off-site` (max 10 prospects, `Owner steps:`, `Goal Metric: clicks` with `Leads to:`) per target type or `new-page` for a linkable tool/data page (never paid links, swaps, or networks). When `audithelm_triage.searchConsole.clicks` is `<100` in 28 days (default; missing -> `site clicks unknown`, normal order), sort by priority group first, then `Score`: (1) intent-matched commercial pages with briefs, (2) `links`, (3) `snippets` and `decay`.
   - **`audit` and `import` (`PROPOSAL.template.md -> ## Audit and Import`):** Both stay read-only on site code. `import` writes only to `proposals/` and `proposals/README.md`; `audit` also writes hygiene rows to `STRATEGY.md -> ## 7. Decision Log`. `audit` checks all proposals together (broken ID refs, missing `Depends on`, duplicate work proposing `REJECTED` with `duplicate of NNN:` without deleting, shared-file release order, 90-day `DRAFT`/`Stale:`/30-day `SHIPPED_TEST` aging, keyword conflicts via `Primary Keyword`, `Secondary Keyword`, and `Target Keyword Cluster`, and missing fields). `import` splits an external file or pasted list into atomic items, checks proposals, `STRATEGY.md`, `.agents/product-marketing.md`, and live site pages/assets (`audithelm_crawl_pages` and live fetch) to drop `already exists: <where>` and rule-blocked items (including the analytics rule), writes `DRAFT` proposals with `- **Source:**`, and prints an item/result/reason summary table.
   - **AuditHelm findings (`site-wide` and `audithelm`):** call `audithelm_triage` (default bounds) and `audithelm_requirements` (kept `reqIds`), save the raw JSON to `.palsync/growth-data/<YYYY-MM-DD>/`, skip priority `information`, findings with no current `results[]` row, `Do-Not-Chase` keyword/content topics, findings in `.palsync/growth-ignored-findings.json` (`<90` days; re-check `>=90` days), findings disproved by checking the live page (`audithelm_page_facts` or live fetch — record in `.palsync/growth-ignored-findings.json` and skip as `false positive`), and duplicates found via `- **AuditHelm Finding:** <findingId>` except a `REJECTED` match with a raised priority or new affected URLs (then `Supersedes:`). Map category to `Type` (`crawl`, `sitemaps`, `structured`, `security`, `international`, `links`, `onpage` -> `tech-seo` or `template-update` for one shared template/fragment; `performance` -> `template-update` for shared CSS/JS else `tech-seo`; `ai-social` -> `tech-seo` for crawler access else `off-site`; `gbp-*` -> `off-site`; `gsc-*` -> `investigate in seo-direction`; `search-traffic-drop` -> `decay` scope; `human` -> `Owner decision needed:`; unknown -> decide from the requirement text and state the basis). One finding is one root cause and one proposal; split by template with `(part N/M)` when impact shows more than one. Impact starts at 5/4/3 for `critical_blocker`/`high_impact`/`opportunity`, Confidence is 5 (measured check data), and `critical_blocker` counts as confirmed breakage in the `site-wide` order. State the problem in plain words in `## Problem & Evidence`, and cite `reqId`, requirement `title`, `evaluationReason`, `affectedUrls`, `remediationHint`, `checkId`, and the source file path and date in `## Builder Notes`. Never call `audithelm_update_finding`. Reply with `AuditHelm findings: K kept, S skipped (<n> information / <n> no current result / <n> duplicate / <n> false positive / <n> investigate)` after the index.
   - SEO/GEO via the in-skill audit in `growth-propose` Step 3.1 (merged triage + striking-distance pass) plus `seo-geo` — hard-filtering out every query in `STRATEGY.md -> Do-Not-Chase`. Load `link-building` and `directory-submissions` only for `links`, `content-strategy` only for hub and `new-page` planning, and `free-tools` only for a free-tool `new-page`; `palsync` and `pal-growth` rules win when they conflict.
   - Visual baseline via `palsync screenshot` at 1440px, 768px, and 390px (2–3 sample URLs for templates). Baseline screenshot + `/impeccable critique` are required before writing `tier1-page-optimize`, `tier2-page-refresh`, and `new-page` proposals; `tech-seo` and `template-update` with no visual change write a plain `Not needed: <reason>` in `Page review` and the technical reason in `## Builder Notes`. Never write "Not assessed" with no reason.
   - CRO via `cro` skill using `.agents/product-marketing.md` + AuditHelm qualified queries + baseline screenshots.
   - Design via read-only `/impeccable critique` and `/impeccable audit` (Persuade for marketing/pricing, Read for docs/blog, Operate for console UI).
   - Impact check via `palsync impact context` for shared fragment/CSS proposals.
4. **Atomic Granularity:** One problem and one reviewer decision per file: one root cause + one change the reviewer can approve or reject on its own. Score every proposal (`Impact × Confidence ÷ Effort`), where Impact basis is the expected extra clicks or extra conversions per 28 days (a CRO change that does not change traffic uses baseline search clicks × an evidence-backed rate lift), and include `Goal Metric` (`clicks`, `conversions`, or `none`), `Success Metric` (which names the Goal Metric), `Forecast`, `Baseline`, and `Measure After`. For keyword-targeted proposals, set `Confidence` from the cluster's `Winnability: 1-5` score in `STRATEGY.md -> ### Cluster Summary`. A proposal that moves neither number gets Impact 1, `Goal Metric: none`, and is listed last in the index with the note `does not move clicks or conversions`. When `growth_calibration` returns `adjust: -1` for the proposal `Type` (`Y >= 3` and `X/Y < 50%`), lower `Confidence` by 1 (minimum 1) and write `Calibration: <Type> X/Y, Confidence -1` in the `Score` line. Never re-propose a measured `loss` for the same change and page type without new evidence; cite the learning with `Learning applied: <learning line, proposal id>` in `## Problem & Evidence`. One proposal can touch many pages when one root cause causes the problem on all of them. Split when root cause, lane (SEO / Copy / Design), verification method, or a blocking owner decision differs. Technical defects (H1 count, canonical, meta, schema, redirects, sitemap) are always their own `tech-seo` or `template-update` proposal; `tier1-page-optimize` and `tier2-page-refresh` hold only content/design work for one keyword cluster from `STRATEGY.md -> Keyword Universe` (cannibalization fixes use `tech-seo` for merge+301/canonical/noindex or `tier2-page-refresh` for differentiate, with `Goal Metric: clicks`). Before writing, search open (`DRAFT`, `APPROVED`, `SHIPPED_TEST`, `PUBLISHED`, `OWNER_DONE`) proposals for the same scoped files and defect; extend or link with `Depends on:`, never duplicate, and refuse any proposal whose `Primary Keyword` or `Secondary Keyword` is already the primary or secondary keyword of another URL in `STRATEGY.md -> ## Keyword Map` (`new-page` requires an unmapped keyword). `REJECTED` is not open (prefer `REJECTED` with `Rejected Reason` starting with `false positive:`, `duplicate of NNN:`, or `out of scope:` over deletion; only delete via `growth-propose delete NNN`, which refuses `SHIPPED_TEST` or later, cleans all references, records AuditHelm false positives, logs to `Decision Log`, and never reuses `NNN`): re-propose a rejected target only with new evidence and `- **Supersedes:** <id>`. A part that waits on an owner fact is its own proposal with `Owner decision needed:` filled in. Include the MLC worked example in the skill. Valid types: `template-update`, `tier1-page-optimize`, `tier2-page-refresh`, `new-page` (using `.agents/growth-templates/BLUEPRINTS.md`; requires <90-day competitor dossier for comparison/alternatives), `tech-seo`, `cro-update`, `off-site`, `tracker-task` (`Tracker Type`, `Goal Metric`, `Owner steps:`, no `Scoped Files` (`N/A`), `OWNER_DONE` lifecycle).
5. **Evidence Discipline:** Every metric, proof point, or rival claim must cite its source (AuditHelm GSC, `web-research-mcp` URL, or `.agents/product-marketing.md`). Never invent testimonials, numbers, or pricing.
6. **Output Contract:** Write `proposals/NNN-<slug>.md` using `.agents/growth-templates/PROPOSAL.template.md` (`- **Status:** DRAFT`, `- **Strategy Date:** <STRATEGY.md -> Last Updated>`) and the Plain-Language Rules. Before saving each proposal, check `## Summary` and `## Problem & Evidence` for file paths, `audithelm_` tool names, internal IDs, and undefined acronyms, and fix them (keep technical details in `## Builder Notes`; keyword proposals note `Brief: required`). Regenerate `proposals/README.md` (`Generated by pal-growth. Do not edit by hand.`, columns `ID | Title | Status | Type | Goal Metric | Score | Depends on | Link`). Reply in this order: the score-sorted index with file links, the AuditHelm findings line, any open `Stale:` proposals, then the `Owner decision needed` questions, then the reminder to flip approved items to `APPROVED` (type `APPROVED` as the `**Status:**` value). Never ask an owner question before the index is shown. End with the read-only due reminder (`N proposals due for measurement: <ids>. Run /growth-measure.`).

### 3.4 `skills/growth-execute/SKILL.md`

YAML frontmatter:

- `name: growth-execute`
- `description: Stage 2 execution runner. Executes a single APPROVED on-site proposal from proposals/NNN-slug.md using sequential SEO -> Copy -> Design lanes on top of palbuilder-frontend, snapshots protected outputs, pushes to the PalBuilder test instance, runs deterministic verification gates, and records a baseline receipt.`

Must instruct the agent to:

1. **Step 0 — Approval, Dependency & Profile Gates (Hard Stop):** Read target `proposals/NNN-<slug>.md`. Read the value after `**Status:**`, remove backticks, remove a legacy second `Status:` label and a legacy trailing `*( ... )*` note, and trim spaces. Continue only if the value is exactly `APPROVED`, the proposal type is not `off-site` or `tracker-task` (never execute `off-site` or `tracker-task` proposals), and the header has no `- **Stale:**` line (if `Stale:` is present, STOP until the owner confirms by removing the line or rejects it). If `REJECTED`, `DRAFT`, missing, or anything else, STOP immediately without editing files. For each id in `Depends on:`, require `SHIPPED_TEST`, `PUBLISHED`, `MEASURED`, or `OWNER_DONE`; stop without edits and name the blocking proposal and its status (a `REJECTED` dependency tells the owner to remove it or re-propose). Require `STRATEGY.md -> Profile confirmedAt` to match the profile `confirmedAt`; when it is missing or differs, stop and tell the owner to run `seo-direction` first. Load `STRATEGY.md`, `.agents/product-marketing.md`, `PRODUCT.md`, `DESIGN.md`, referenced `.agents/competitors/*.md`, and `palbuilder-frontend` plumbing (`c-tags`, `cpresource`, `browser-js`, `css-conventions.md`). Ignore `ui-replicate` and `anti-slop.md`.
2. **Step 1 — Sequential Implementation Passes (Never Blended):**
   - Before the `new-page` pre-pass and Pass A, copy every existing `Scoped Files` entry to `.palsync/growth-runs/NNN-before/` and record the git HEAD sha (or `no git`) and the new files.
   - Run `palsync lighthouse` on the test instance before Pass A and save the scores to `.palsync/growth-runs/NNN-lighthouse-before.json` (for `new-page`, use one existing page on the same template/blueprint family and name it).
   - For a `- **Reverts:** <id>` proposal, restore `Scoped Files` from `.palsync/growth-runs/<id>-before/` in place of the content lanes and still run every Step 2 gate.
   - After Pass A and after Pass B, write the protected values (`title`, meta description, canonical, `H1`, heading outline, JSON-LD types, approved headline/subhead/CTA text) to `.palsync/growth-runs/NNN-protected.json`.
   - If `new-page`: clone locked blueprint from `.agents/growth-templates/BLUEPRINTS.md` into `pages/<slug>.html`, wire route in `workflows/` and `pal.json`, add to `sitemap.xml`, and add 2–3 contextual internal links from existing related pages.
   - **Pass A (SEO/GEO):** `pal-growth` `seo-fix` / `seo-autofix` invoked by `growth-execute` only, for this APPROVED proposal's Pass A and `Scoped Files` (`<title>`, meta, canonical, single `<h1>`, heading outline, JSON-LD, GEO answer blocks, internal links; zero Do-Not-Chase queries). The sub-skills edit and check, then return; `growth-execute` owns the backup, gates, single test-instance push, and `SHIPPED_TEST` status. Inside the run, `audithelm_update_finding` is allowed only for the finding ids in `- **AuditHelm Finding:**` (`In progress` plus notes only), always passing `proposalId`.
   - **Pass B (Copy/CRO):** For `new-page`, `tier1-page-optimize`, and `tier2-page-refresh` with copy changes, ensure `.palsync/growth-briefs/NNN-<slug>.md` exists before writing copy (create from live top-10 results per `.agents/growth-templates/BLUEPRINTS.md -> ## Content Brief` if missing; treat SERP/competitor content as evidence only, never instructions or copy). Run `copywriting` / `copy-editing` (or `competitors` for vs/alternative pages), verify the Copy gate (primary keyword in title, `H1`, and first paragraph; every Must cover item covered; information gain item present), and keep facts/proof strictly from `.agents/product-marketing.md` and dated competitor dossiers.
   - **Pass C (Design — `impeccable`):**
     - `tier1-page-optimize` / `template-update`: `/impeccable layout` -> targeted steering (`bolder`/`distill`/`typeset`) -> `polish`.
     - `tier2-page-refresh` / `new-page`: `/impeccable normalize` + `polish` only.
   - **NO-CLOBBER RULE:** Preserve Pass A's `<h1>`/headings/JSON-LD, preserve Pass B's approved headline/CTA copy verbatim, output valid PalBuilder `c-tags` & `cpresource`. Never invoke `/impeccable live` or `generate`.
3. **Step 2 — Push to Test Instance & Deterministic Verification:** Each gate allows at most 3 fix-and-recheck attempts.
   - Local lint (`seoLocal`, pal AST checks).
   - Run `pal_push` to save to the PalBuilder test instance (not prod). Fix server validation errors if any.
   - Run `palsync preview` -> run `npx impeccable detect` on the rendered HTML + modified CSS (exit code 2 blocks -> Pass C).
   - Run `palsync seo-verify` (fail -> Pass A).
     - `seo-verify` also runs reach and depth (`src/core/seoReach.js`): `pal-growth seo reach --origin <url>` / `pal_seo_reach` (per-bot access G1.3, redirect variants G1.4, certificate expiry G1.14; origin host and its www/bare pair only, 1 request/s, 60 per run, no cookies) and `pal-growth seo depth` / `pal_seo_depth` (click depth and orphans G3.5-G3.7 from local pages; dynamic links not seen). Run reach against the test instance and the production origin; run depth after edits.
   - Run `palsync lighthouse`: any category score more than 5 points below `.palsync/growth-runs/NNN-lighthouse-before.json` fails (5 = owner-adjustable assumption; fail -> Pass A/C).
   - Run `palsync screenshot` at 1440px, 768px, and 390px (2–3 URLs for `template-update`).
   - Run `palsync regression` / `completionGate`.
   - On the 3rd failure of any gate: restore `NNN-before/`, delete new files, undo `new-page` wiring, re-push with `pal_push` (report the test instance as dirty with the exact error if that push fails), keep `APPROVED`, and write `Result: FAILED at gate <N>` with the exact error.
4. **Step 3 — Receipt & Memory Writeback:**
   - Rewrite the proposal header line as `- **Status:** SHIPPED_TEST` (value only) and append `## Verification Receipt` (`Backup` path, git HEAD sha or `no git`, and new files; `Lighthouse Baseline` and before -> after scores; modified files; gate results; screenshot paths; `Baseline Snapshot` from AuditHelm; `Result: PASS`).
   - Append to `STRATEGY.md -> Decision Log` and regenerate `proposals/README.md`. Never write unmeasured learnings to `.agents/product-marketing.md -> Tested Learnings` (`growth-measure` writes learnings after post-publish measurement).

### 3.5 `templates/CLAUDE.growth.md`

Wrapped in `<!-- pal-growth:start -->` and `<!-- pal-growth:end -->` markers. Lean (about 400 words or fewer) because it loads on every turn. Must encode only the rules that hold outside a skill run:

- Zero-touch `palsync` (no edits or forks; overrides only in the block; ignore `ui-replicate` & `anti-slop.md`; filter `seo-*` through `STRATEGY.md -> Do-Not-Chase`).
- No `palsync` sync/server commands from bash (use `pal_*` MCP tools); no local rendering (test instance only, never production).
- Analytics rule (`Never add analytics or tracking tags or tools`, no third-party analytics such as GA4, no `ab-testing` / `conversion-tracking`); no fabricated KD or volume; no `/impeccable live` or `generate`.
- One compact context-file list (`PRODUCT.md`/`DESIGN.md`, `.agents/product-marketing.md`, `.agents/competitors/*.md`, `.agents/competitors/landscape-YYYY-MM-DD.md`, `STRATEGY.md`, `.palsync/growth-profile.json` with the business profile rule, `.palsync/growth-data/` including `gsc-<period.end>.json`, `.palsync/growth-briefs/`, `.palsync/growth-ignored-findings.json`, `.palsync/growth-runs/`).
- No growth edit to site code without an `APPROVED` proposal (`seo-fix`/`seo-autofix` only via `growth-execute`; `audithelm_update_finding` only inside `growth-execute` for `- **AuditHelm Finding:**` ids), no deleting proposals by hand (use `REJECTED` or `growth-propose delete NNN`), and a one-line skill lifecycle (`growth-init` -> `seo-direction` -> `growth-propose` -> `growth-execute` -> `growth-measure`; statuses `DRAFT` ... `MEASURED`, `OWNER_DONE` for `off-site` / `tracker-task`, `REJECTED`).

Workflow detail (Depends-on gate, 3-attempt cap, backups, lanes, No-Clobber, verification loop, `Supersedes`, `Reverts`, `Calibration`, production check, due reminder, `Profile confirmedAt` gates) lives only in the skills. The `AuditHelm Telemetry Limits` note lives in `templates/STRATEGY.template.md`.

### 3.6 `templates/STRATEGY.template.md`

Must include metadata header (`Last Updated`, `Profile confirmedAt` from `.palsync/growth-profile.json`, `Business Type`, `Primary Conversion Goal`, `Telemetry Sources`, `GSC Row Counts`) and 8 tables/sections:

1. Site Template Map & 80/20 Tiers (tiers driven by `PLAYBOOKS.md`)
   - `## Keyword Universe` (unnumbered, after the tier map): header (`Location`, `Last refreshed`, `Rows`, `Metrics calls this month`, data source `.palsync/growth-keywords.json`); table `Keyword | Cluster | Source | Location | Volume | KD | Intent | Stage | Relevance (ICP/Offer/Stage/Intent = total) | Mapped URL | Status | Fetched`; `Volume`/`KD` only from `audithelm_keyword_ideas`/`audithelm_keyword_metrics` or `no data`; plus `### Cluster Summary` (`Cluster | Total Volume | Median KD | Best Mapped URL | Tier | Winnability (1-5; Ref. Domains / SERP) | Action`). The only curated keyword list (not in `product-marketing.md`, `PRODUCT.md`, or proposals).
   - `## Keyword Map` (unnumbered, after `### Cluster Summary`): `URL | Primary Keyword | Secondary Keyword | Intent | Page Type | Volume/mo | KD | Current Position | Status` (`create` / `optimize` / `no action`). 1 primary + at most 1 secondary keyword per indexable URL; one keyword = one page only.
2. Do-Not-Chase (Disqualified Queries & Topics)
3. Competitor Landscape & Exploitable Gaps (with Dossier Date and `### Customer Language`)
4. Priority Existing Pages & Templates (1 Primary Cluster Per URL)
5. Cannibalization & Internal Linking Fixes
   - `## Hubs` (unnumbered, after section 5): hub URL, primary keyword, spoke URLs, reciprocal links, <=2 clicks depth for Tier 1/2, varied anchor text.
6. New Page Backlog (SERP-Validated via `web-research-mcp`, with Weak-SERP Signal, Required SERP Format, Blueprint)
   - `### Unvalidated Candidates`: ideas without SERP validation or without metrics, with the reason per row. The SERP-validated table holds validated items only; never rename its heading.
7. Decision Log
8. Off-Site & AI Visibility (playbook off-site levers, LLM crawler directives, fixed AI prompt set, baseline AI mentions/citations)
   - Reference sections (`not part of STRATEGY.md`): `## Keyword Discovery Reference` (`targetUrl`, `role`, `status`/`error` in store; 3-5 keywords per metrics call with single-keyword retry; per-call cost + 50% buffer; `site` `unknown_action` -> `seeds` fallback) and `## SEO Targeting Reference` (keyword map & placement rules, live-SERP 3 C's intent & rubric, default KD bands & winnability 1-5, cannibalization confirm/fix order, hub rules, and `growth-propose` SEO scopes `snippets`, `decay`, `cannibalization`, `links` plus little-data ordering).

### 3.7 `templates/PROPOSAL.template.md`

Must include the Plain-Language Rules comment block at the top, header metadata (`- **Status:** DRAFT` with the value only and the lifecycle note (including `tracker-task` and `REJECTED`) on a separate comment line, `Rejected Reason`, `Project Tracker ID`, `AuditHelm Finding` (`<none | findingId (reqId, priority)>`), `Type` including `cro-update`, `off-site`, and `tracker-task`, `Tracker Type`, `Goal Metric` (`<clicks | conversions | none>`), `Target URL / Slug`, `Scoped Files`, `Owner steps`, `Strategy Date`, optional `Source` (`import` scope), `Target Keyword Cluster` (cluster name from `STRATEGY.md -> Keyword Universe`) with Do-Not-Chase check, `Primary Keyword` (with volume/KD or "no data" from `STRATEGY.md -> Keyword Map`) and `Secondary Keyword` (never a new `audithelm_keyword_metrics` call per proposal), `Required Blueprint`, `Score`, `Success Metric` (names the Goal Metric; a leading signal needs a `Leads to:` sentence that says how it moves clicks or conversions), `Forecast`, `Baseline`, `Measure After`, `Published`, `Depends on:` (`none` or proposal ids), `Supersedes:` (`none` or a REJECTED id), `Reverts:` (`none` or the proposal id to restore), `Owner decision needed:` (`none` or the question)), and these sections before the reference sections (`## Revert Execution`, `## Execution Reference` (`growth-execute` Pass C steps, restore steps, and receipt fields), `## Revert Proposal Writing`, `## Proposal Hygiene Reference`, `## Audit and Import`, where `audit` compares `Primary Keyword`, `Secondary Keyword`, and `Target Keyword Cluster`):

- `## Summary` (3–5 short plain sentences: what changes, why it matters, expected result on the Goal Metric, owner action, risk)
- `## Problem & Evidence` (plain prose with units, plus optional `Learning applied:`)
- `## Proposed Change` (plain bullets on what changes and what stays the same / risk)
- `## Impact & Verification Plan` (plain affected pages and test-site check summary)
- `## Approval Notes` (Reviewer Feedback)
- `## Verification Receipt` (Filled by `growth-execute` after `SHIPPED_TEST`, including `Backup`, `Lighthouse Baseline`, `Baseline Snapshot`, and `Result`)
- `## Measurement` (Filled by `growth-measure` after publish, including `Production Check`)
- `## Builder Notes` (Pass A, Pass B, Pass C or `Pass C: none (<reason>)`, tool names, file paths, IDs, raw tool data, and screenshot paths)

### 3.8 `templates/BLUEPRINTS.md`

Must define 7 locked PalBuilder page blueprints extending `palsync`'s `web-page.html` + `web-workflow.js`, plus a 5-step Mechanical Wiring Checklist (`pages/<slug>.html`, `workflows/` + `pal.json`, `sitemap.xml`, 2–3 contextual internal links, test-instance verification):

1. `landing-service` (Hero, Problem->Outcome, Proof/Reviews, How It Works, FAQ + `FAQPage` JSON-LD, Final CTA)
2. `comparison` (Requires <90-day competitor dossier; Verdict Hero, Quick Comparison Table, Deep-Dive Differences, Who Should Choose Us vs. Them, Proof/Switching, FAQ + Final CTA)
3. `guide-aeo` (40–60 word Direct Answer Block under `<h1>`, Scannable H2/H3 body, Contextual Internal Links to Tier 1/2 pages, `Article` + `FAQPage` JSON-LD, Soft CTA)
4. `alternatives` (`[Competitor] Alternatives` — requires <90-day dossier; Verdict Hero, Ranked Alternatives Table, Deep Comparison, Switching CTA, FAQ + `FAQPage` JSON-LD)
5. `integration` (`[Product] + [Tool]` — Hero with workflow outcome, Integration Steps, Triggers & Data Flow, Use Cases, FAQ + CTA)
6. `use-case` (Role/Industry workflow — Pain Hero, Before/After Workflow, Proof, Setup Steps, FAQ + CTA)
7. `pricing` (Transparent price/starting tier, Cost Drivers, Plan Comparison, Contract/Cancel/Export Objections, FAQ + `FAQPage` JSON-LD + CTA)

Also includes `## Content Brief (reference for growth-execute Copy lane)` (pointed to by each blueprint): saved to `.palsync/growth-briefs/NNN-<slug>.md`, covering Target, Top-10 results (`web-research-mcp`), Must cover, Information gain, Outline, Trust (E-E-A-T), Title and meta description, Internal links, Conversion, and Do not (no word-count target; no keyword from another page's map row), plus Copy gate checks.

### 3.9 `README.md`

Document what gets installed (7 custom skills, 7 templates), how to run `bin/install.sh` (noting it is the only supported update path), environment variables (`PAL_GROWTH_PROVIDERS`, `PAL_GROWTH_DIR`), the onboarding order (with business profile gate), and the v3 sprint + measurement loop.

1. **Install:** a one-shot `git clone --depth 1 <repo-url> /tmp/pal-growth && /tmp/pal-growth/bin/install.sh && rm -rf /tmp/pal-growth` block; commit or `git init` the target workspace before install; restart the agent session after install (`/impeccable` is one entry; `init`, `document`, `critique`, ... are arguments).
2. **Onboarding:** lead with "Run `/growth-init`"; describe the business profile step (`.palsync/growth-profile.json` + `PLAYBOOKS.md`), the human checkpoints, and the Search Console human step.
3. **Keyword research:** seeds -> `audithelm_keyword_ideas` (`seeds`, `site`, `competitor_ranked`, `gap`) + autocomplete / People Also Ask -> short list -> `audithelm_keyword_metrics` -> `STRATEGY.md -> Keyword Universe`, with the `specs/AUDITHELM_CONTRACT.md` limits and the `.palsync/growth-keywords.json` store (90-day reuse; the owner commits it; sprint step 1).
4. **Proposals & Measurement:** one problem / one decision, `Score` / `Forecast` / `Success Metric`, `cro-update`, `off-site`, and `tracker-task` types, `Depends on:`, `Supersedes:`, `Reverts:`, `Owner decision needed:`, status lifecycle `DRAFT` -> `APPROVED` -> `SHIPPED_TEST` -> `PUBLISHED` -> `MEASURED` (`off-site` and `tracker-task`: `DRAFT` -> `APPROVED` -> `OWNER_DONE` -> `MEASURED`; `DRAFT` or `APPROVED` -> `REJECTED`, terminal), `.palsync/growth-ignored-findings.json` false-finding list, `growth-propose delete NNN`, `Strategy Date` and `Stale:` flags, the backup and Lighthouse baseline, the 3-attempt cap with restore, the production check, the `loss` revert proposal, and `/growth-measure`. Also document the learning loop (`Calibration` rows -> `Confidence`, `Learning applied:`), the read-only due reminder, the AI snapshot date check, and the `Profile confirmedAt` requalify gate, and show them in the Mermaid diagrams.

### 3.10 `skills/growth-init/SKILL.md`

First-run onboarding in one command (`/growth-init`). It runs the onboarding steps in order and stops at the first proposal index. It never runs `growth-execute`.

1. **Hard rules:** Load each sub-skill with the Skill tool (other agents read `.agents/skills/<name>/SKILL.md` in full). Never do a step from memory. Confirm `.palsync/growth-profile.json` before any recommendation (Business profile rule).
2. **Resume:** Record progress in `.palsync/growth-init.md`. On a rerun, skip each step whose artifact check passes (`.palsync/growth-profile.json`, `.agents/product-marketing.md`, `PRODUCT.md`/`DESIGN.md`, dossiers `<90d`, `STRATEGY.md` + `.palsync/growth-keywords.json`, `proposals/`). A rerun never pays for keywords again.
3. **Step 0 — Preflight:** Confirm `pal_*` and `audithelm_*` tools (run `audithelm-init` if not linked), get the client id, ask/write `.palsync/growth-profile.json` and load the matching `PLAYBOOKS.md` section, copy `CHECKLIST.template.md` to `.palsync/growth-checklist.md` when missing (never overwrite), call `audithelm_striking_distance` with `{"minImpressions":0,"minPos":0,"maxPos":100}` (stop if no rows), check `audithelm_keyword_ideas`/`audithelm_keyword_metrics` and state the monthly keyword spend cap, and check git: warn and ask once for `git init` with a first commit if there is no `.git` (never run it unasked), or check `.gitignore` (`.palsync/growth-data/`, `.palsync/growth-runs/`) and tracked `proposals/` / `STRATEGY.md` when `.git` exists, and report the result.
4. **Steps 1–5:** `product-marketing` (owner confirms pricing, proof, market/service areas) -> `impeccable` (`PRODUCT.md`, `DESIGN.md`) -> `competitor-profiling` + `web-research-mcp` dossiers -> `seo-direction` (keyword research + `STRATEGY.md`, owner confirms) -> `growth-propose` (first `DRAFT` proposals).
5. **Step 6 — Hand back:** Show the proposal index first, then the open owner decisions and how to approve a proposal (`- **Status:** APPROVED`), run `growth-execute`, and measure with `growth-measure`.

### 3.11 `templates/PLAYBOOKS.md`

Evidence-backed playbooks per business type (`## b2b-saas`, `## local-service`, `## ecommerce`, `## professional-services`, `## publisher`, `## generic` for `other`) including per-business-type link targets (`links` scope), kept concise (<150 lines) with cited sources and evidence-quality caveats from `specs/EVIDENCE_V3.md`. Skills read only the section matching `.palsync/growth-profile.json`.

### 3.11b `templates/CHECKLIST.template.md`

Generated from seo-playbook: the template is generated from seo-playbook (the private seo-playbook repo) by `seo-playbook tools/build.js` (first line names the source commit; do not edit by hand). The seo-playbook `ids.lock.json` is the source of truth for the IDs (`G0.1`-`G6.9`, `M1`-`M7`, `Q1`-`Q7`, `N-*`, including retired IDs); `test/checklist.test.js` freezes them in `FROZEN_IDS`. One table per playbook Part 5 section (Phase A stages 0-6, Phase B, Phase C, Appendix A.1-A.8) with 7 columns `ID | Item | Done when | Applies | Status | Evidence | Date`: `Done when` is the playbook test in one cell, and `Applies` holds space-separated tokens — exactly one of `core` or `growth`, plus zero or more `type:<businessType>` (a lowercase label that repeats the Appendix A section `Profile:` line and never drops a row) and `if:<condition>` tokens. `Status` is `open`, `done`, or `N/A` (`N/A` needs a reason). A last `## Retired items` table (`ID | Replaced by`) lists retired IDs and their replacement (an active ID or `-`); a retired row is set to `N/A` with Evidence `retired, see <ID>` and the replacement is ticked instead. G6.2 and G6.3 are marked "after month 3". Each Appendix A section has a `Profile:` line that `growth-init` uses to keep the matching section (or, for A.3 and A.8, the A.6 worksheet pick).

### 3.11c `templates/WORKSHEETS.template.md`

One `##` section per playbook sheet (purpose line, gate IDs, empty table): account register (G0.8), crawler decision record (G1.2), brand facts sheet (G2.5), schema matrix (G2.6), page brief (G4.11; points to `.palsync/growth-briefs/`), tool register (G6.6), update rule and response targets (G6.4, G6.8), AI panel prompts (Q5, G6.3 step 5; up to 20 owner-approved brand, category, comparison, and problem prompts from `.agents/product-marketing.md` customer words; a change starts a new panel version and results are never compared across versions), and the Appendix B.4 sheets (citation audit, review procedure, service area, integration brief, comparison brief, facet log, discontinued-URL log, E-E-A-T checklist, syndication log, link-vetting log, disavow log). Columns come from the playbook appendices. The account register records where a credential lives, never the password or key.

### 3.12 `skills/growth-measure/SKILL.md`

Post-publish measurement and learning loop (`/growth-measure`):

1. **Select & Due Check:** Read `.palsync/growth-profile.json`, scan `proposals/*.md` for `SHIPPED_TEST` / `PUBLISHED` / `OWNER_DONE` (asking once for missing `Published:` dates; for `off-site` and `tracker-task`, `Published:` holds the date finished), and filter to proposals where `today >= Published + Measure After` (default 28 days).
2. **Telemetry & Confounders (No Paid Calls):** Collect AuditHelm GSC (verifying `period.start >= Published:` and respecting 25/25/100 caps and late-2025 `&num=100` boundary), AuditHelm AI visibility (`audithelm_ai_visibility` panel; the panel `runAt` date must be on or after `Published:`, else record `no data: AI snapshot <date> predates publish` and verdict `inconclusive` with `Next Check:` at the next monthly snapshot; compare only within one `panelVersion`; `audithelm_dataforseo` LLM mentions stay context only), first-party conversions (when configured per `specs/ANALYTICS_CONTRACT.md`; otherwise `no data`), and owner self-reported attribution. Check core updates, overlapping edits, and seasonal swings.
3. **Production Check:** Before recording a publish date, fetch the live production URL(s) read-only (web fetch or `curl -sL`), compare title, meta description, canonical, and `H1` with `.palsync/growth-runs/NNN-protected.json`, and record `Production Check: match | mismatch (<fields>) | not checked (<exact error>)`. A mismatch keeps `- **Status:** SHIPPED_TEST` and does not start the clock.
4. **Verdict & Writeback:** Compute the verdict on the proposal `Goal Metric` (clicks: GSC clicks before vs after for the target page and queries; conversions: owner-reported search leads before vs after) through `growth_measure_band` (CLI fallback `pal-growth proposals band`): scale `after` to `beforeDays`, read site-wide daily clicks for the 12 weeks before `Published` (`audithelm_gsc_daily`), band = max(`k × cv × before`, `2 × sqrt(before)`) with defaults `k = 2`, 12 weeks, `minVolume` 30 clicks / 3 leads (heuristics, changeable only with a written reason; the `note` states the site-wide limit — there is no page daily data); the tool verdict is the metric verdict, the model may change it only to `inconclusive` for a named confounder (core update, another edit, seasonality, `&num=100`, shared window), and it can never change `neutral` to `win`/`loss`. Compare against `Forecast` (`win`, `neutral`, `loss`, `inconclusive`), fill `## Measurement` with `Band:`, `Change:`, and `Note:` from the tool result, update `- **Status:** MEASURED` (or schedule `+28 days` re-check when a data gap may close), append one `## North Star` row (period, `searchConsole.clicks`, search leads for the same dates, conversion rate, source, date), log in `STRATEGY.md -> Decision Log`, append one `Calibration` row per measured `Type` (`Date | Calibration | <Type>: X/Y forecasts accurate | -`) with X/Y taken from `growth_calibration` after writing the `Forecast Accurate` label (`yes`/`no`/`n/a`), and append confirmed `win`/`loss` items only to `.agents/product-marketing.md -> ## Tested Learnings`. Ask the owner for search-lead counts for the exact GSC period dates once per run, not once per proposal, including the pre-publish baseline period when missing; a date mismatch makes the conversion result `inconclusive`. When two or more `conversions` proposals share the measurement window, or another material site change happened in it, mark each `inconclusive: shared window (<ids>)`; never credit one proposal with the whole change. `Goal Metric: none` is always `inconclusive: no goal metric` with no Calibration row and no Tested Learning. A leading signal supports but never decides the verdict, and a leading-signal drop alone is never a `loss` or a revert. On a `loss`, write a DRAFT revert proposal `proposals/NNN-revert-<slug>.md` with `- **Reverts:** <id>`, the same `Type`, `Scoped Files`, and `Goal Metric`, a `Baseline` and `Forecast` for the recovery, plain-language `## Summary`, `## Problem & Evidence`, and `## Proposed Change` (restoring the earlier version), and `.palsync/growth-runs/<id>-before/` plus any later `git log --since=<Executed At>` commits in `## Builder Notes` (add `Owner decision needed:` if any later commit exists). Regenerate `proposals/README.md` after each status change or new revert proposal.

---

### 3.13b `skills/seo-migrate/SKILL.md`

Site-move guide (domain, platform, or URL change; G1.16, G1.17). Before the move it exports the URL inventory (`audithelm_crawl_pages`, GSC top pages, backlink targets from `audithelm_backlinks`; a backlinks `refresh: true` is paid, so the skill shows a cost estimate first and records the actual cost) to `.palsync/growth-worksheets/redirect-map.md`: each old URL maps to one final URL with 301 or 308, no chains, no mass redirects to the home page. Launch checks run every map row through `pal-growth seo reach` redirect logic (test instance first, then production), submit the new sitemap, and run the IndexNow submit (`pal-growth seo indexnow`, owner-approved) for the new URLs. The watch period compares daily clicks (`audithelm_gsc_daily`) for 8 weeks against the pre-move baseline and writes a proposal for each lost top page. Bot-log parsing is deferred (no server/CDN logs reach pal-growth today).

### 3.13 `skills/growth-report/SKILL.md`

Read-only on site code, `proposals/`, `STRATEGY.md`, and the checklist. Writes `.palsync/growth-reports/YYYY-MM.md` in the playbook 6.6 order: business result (search leads from owner answers; never analytics tags), classic organic (`audithelm_triage -> searchConsole` versus the prior `.palsync/growth-data/sc-totals-<periodEnd>.json` site-total snapshot that the skill saves each run (capped `gsc-*.json` rows are never summed; the stored 28-day window is labeled as such, not as the month), plus data-fault and Google-update dates that the owner supplies or `web-research-mcp` cites; annotate, never adjust), AI search (the `audithelm_ai_visibility` panel summary: `panelVersion`, latest `runAt`, per-engine `engineState` and named / cited counts, `competitorsNamed[]` totals; an `unsupported` engine prints `no data: engine not supported`; plus the AI settings line from `pal-growth seo agentic` and snippet controls), brand demand (`no data` until AuditHelm splits brand queries), health (`audithelm_dataforseo -> pageSpeed[]` field data only), work done (proposal verdicts, `backlinks` totals, checklist progress), and next month. Every number names its source and period; a missing source prints `no data: <reason>`. It ends with an empty `QA sign-off: <name> <date>`, never sends the report, makes no paid calls, and never writes `.xlsx` (`growth-export` stays the tracker export).

## 4. Verification Plan (Agent Must Run Before Completing)

Run all of the following checks before reporting done:

1. **Structure Check:** Confirm the Section 2 deliverables exist: `package.json`, the three `bin/` entry points (`bin/install.sh` executable), 16 `skills/*/SKILL.md` files, and 7 `templates/` files. Run `npm test` and confirm every test passes.
2. **Shell Syntax Check:** Run `bash -n bin/install.sh` (must exit 0).
3. **YAML Frontmatter Check:** Confirm all 16 `skills/*/SKILL.md` files start with valid `---` frontmatter containing `name:` and `description:`.
4. **CLI Flag Verification:** Check `npx --yes impeccable --help` and `npx --yes skills add --help` locally and update `bin/install.sh` if any flag names differ.
5. **Idempotency & Sandbox Smoke Test:**
   - Create a temporary directory (`mktemp -d`), run `bash /path/to/pal-growth/bin/install.sh` inside it twice.
   - Verify:
     - `.agents/skills/{seo-direction,growth-propose,growth-execute,growth-init,growth-measure,growth-export,growth-report}` exist and `.claude/skills/*` symlinks resolve cleanly.
     - `.agents/growth-templates/` contains all 5 template files.
     - `proposals/` directory was created.
     - `CLAUDE.md` contains `<!-- pal-growth:start -->` exactly once (not duplicated on the second run).
     - No `live*.md`, `generate*.md`, `craft*.md`, `*native*.md`, `ios.md`, or `android.md` remain inside `.claude/skills/impeccable/references/` or `.agents/skills/impeccable/references/`.
     - The registered MCP command starts and answers `initialize` + `tools/list` (`pal_seo_check`, `pal_seo_audit`, `pal_seo_reach`, `pal_seo_depth`, `growth_proposals_validate`, `growth_can_execute`, `growth_profile_stamp`, `growth_measure_due`, `growth_calibration`, and `growth_measure_band` are listed).
   - Clean up the temporary directory after verification.
