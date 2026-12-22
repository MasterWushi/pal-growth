# Purpose — `pal-growth`

## Mission

`pal-growth` is a standalone overlay for `palsync` (CloudPiston PalBuilder) workspaces. It adds SEO, conversion, competitor research, and web design workflows without changing `palsync`. It also ships the SEO/AuditHelm runtime: the `pal-growth-mcp` MCP server and the `pal-growth` CLI.

**North Star:** All work must raise one of two numbers — search **clicks** (Google Search Console clicks from AuditHelm) or **conversions** (visitors from search who become leads or customers). Every proposal names the number it moves (`Goal Metric`). A leading signal (rank, impressions, links, AI citations) needs a `Leads to:` sentence that says how it moves clicks or conversions; it supports the verdict but never decides it. A proposal that moves neither gets Impact 1, `Goal Metric: none`, and is always `inconclusive: no goal metric`.

Until first-party analytics is configured, measure clicks from `audithelm_triage` (never sum capped rows) and conversions from owner-reported search leads ("How did you hear about us?" = a search source). Write `no data` when a number is missing; never estimate it.

## Audience

- **Site owners** of PalBuilder sites who run the growth workflow in their workspace.
- **Agents** working in those workspaces (Claude Code, Codex, Pi) that load the skills and call the MCP tools.
- **pal-growth developers** who maintain this repo, its installer, skills, templates, and runtime.

## Non-Goals

- pal-growth is not a fork or replacement of palsync. It only adds skills, templates, and tools on top.
- It is not an analytics or tracking product.
- It does not build, host, or render sites. PalBuilder and palsync do that.
- It does not ship on its own. The owner decides what is published.

## Hard Constraints

- **Zero changes to palsync.** Do not edit or fork palsync code or bundled skills. Reuse its plumbing read-only (preview, lock, stableStringify, credentialStore, keychain, MCP context/envelope/toolSchema). Overrides live only in the target workspace `CLAUDE.md` managed block (`<!-- pal-growth:start -->` … `<!-- pal-growth:end -->`). Never run palsync sync/server commands (`push`, `pull`, `status`, `validate`, `test`, `pkill`/`kill`) from Bash; use the `pal_*` MCP tools.
- **pal-growth owns the SEO skills.** `palbuilder-seo`, `seo-direction`, `seo-fix`, `seo-autofix`, `seo-geo`, `seo-verify`, `seo-migrate`, and `audithelm-init` are pal-growth skills. `seo-fix`/`seo-autofix` run only inside `growth-execute` (Pass A); never standalone.
- **Business profile first.** Before any recommendation, read `.palsync/growth-profile.json` (business type, sales motion, primary conversion, market, deal size). If missing, ask the owner once, write it, and continue. Re-read on each run. Load `## All Business Types` plus only the matching `PLAYBOOKS.md` section (`other` → `generic`).
- **Data sources.** Measure only with AuditHelm (Search Console, AI visibility, audit findings, crawl, keyword tools) and owner-supplied attribution answers, until a first-party analytics source is configured. Keyword difficulty and volume come **only** from `audithelm_keyword_metrics`/`audithelm_keyword_ideas`; a `null` volume means "no data", not 0. Live SERP and competitor research use web research with cited sources. Paid calls (for example `audithelm_backlinks` with `refresh: true`) need a cost estimate with a 50% buffer first; report the actual cost after.
- **Analytics rule.** Never add analytics/tracking tags or tools; never use third-party analytics (for example GA4); never install/reference `ab-testing` or `conversion-tracking`. Use a first-party analytics source **only after** its contract is recorded (`specs/ANALYTICS_CONTRACT.md`) and the owner has configured it. Until then, state the gap.
- **No local rendering.** Verify unpublished changes on the test instance only; read-only production checks after publish (`growth-measure`, `seo-verify`) are allowed. Every visual/performance check is `edit → pal_push` (test instance) `→ preview / screenshot (1440px, 768px, 390px) / pal_seo_audit (Lighthouse)`. The `pal_seo_audit` tool is **advisory** (Lighthouse); `growth-execute` gate 5 fails on a category drop of more than 5 points below baseline.
- **Measurement.** Every proposal carries a forecast and a success metric naming its Goal Metric. `growth-measure` judges the result through the calculated noise band (`growth_measure_band`), writes `- **Forecast Accurate:**`, and appends one `Calibration` row per measured `Type` (none for `Goal Metric: none` proposals, which are always `inconclusive: no goal metric`). `## Tested Learnings` holds only measured wins/losses.
- **Learning loop.** `growth-propose` reads `## Tested Learnings` and `growth_calibration`, lowers Confidence when calibration says so, and hard-stops when `growth_profile_stamp` returns `match: false` (naming `seo-direction` to re-score and re-stamp).
- **Approval lifecycle (human in the loop).** On-site proposals: `DRAFT → APPROVED → SHIPPED_TEST → PUBLISHED → MEASURED`. `off-site` and `tracker-task`: `DRAFT → APPROVED → OWNER_DONE → MEASURED`. `DRAFT`/`APPROVED → REJECTED` is terminal with a `Rejected Reason`. Four lanes: `seo-direction` writes `STRATEGY.md`; `growth-propose` writes `DRAFT` proposals and stays read-only on site code; `growth-execute` runs only `APPROVED` on-site proposals, backs up scoped files first (**approval scope** includes `pages/`, `fragments/`, `styles/`, `workflows/`, `scripts/`, `pal.json`), and is the only caller of `audithelm_update_finding` (MCP tool requires `proposalId`; `In progress` plus notes only, for finding ids in `- **AuditHelm Finding:**`; never `Dismissed`/`Resolved`); `growth-measure` measures shipped proposals and writes a revert proposal on a `loss`. No growth edit without an `APPROVED` proposal; never delete proposals by hand (use `REJECTED` or `growth-propose delete NNN`).
- **Installed third-party skills.** The installer installs pruned `impeccable` (no `live`/`generate`/`craft`/`native`/`ios`/`android`) and 10 `coreyhaines31/marketingskills` skills, with GA4/analytics/`ab-testing`/`conversion-tracking` references pruned. Details live in `bin/install.sh` and `README.md`.
- **Never store secrets in context files.** No passwords or secret keys in any workspace context file (the IndexNow key is public by design); credentials live in the keychain or hidden prompts (`request_secret` with `delivery: "file"`).

## Workspace Context Files

Each target-workspace file holds only what is listed; keep bulk tool output out of chat context.

| File | May hold |
|---|---|
| `PRODUCT.md`, `DESIGN.md` | Brand tone, visual tokens, component patterns. No pricing, offers, or rival claims. |
| `.agents/product-marketing.md` | ICP, offers, pricing, verified proof, Voice-of-Customer objections, competitor list, `## Tested Learnings` (measured outcomes only). |
| `.agents/competitors/<slug>.md` | Dated rival dossiers with source URLs (<90 days before comparison pages). |
| `.agents/competitors/landscape-YYYY-MM-DD.md` | Cross-competitor landscape report. |
| `STRATEGY.md` | Template map, 80/20 tiers, Do-Not-Chase list, competitor gaps, cannibalization/links, backlog, Off-Site & AI Visibility, Decision Log, `Profile confirmedAt`. |
| `.palsync/growth-profile.json` | Confirmed business profile (`businessType`, `salesMotion`, `primaryConversion`, `market`, `dealSize`). |
| `.agents/growth-templates/PLAYBOOKS.md` | Evidence-backed rules per business type; load `## All Business Types` plus only the matching section. |
| `.palsync/growth-keywords.json` | Saved paid keyword results (90-day reuse). |
| `.palsync/growth-ignored-findings.json` | Disproved AuditHelm findings (90-day recheck). |
| `.palsync/growth-data/` | Raw AuditHelm/SERP JSON (`gsc-<period.end>.json` wide history; filtered pulls are not history). |
| `.palsync/growth-briefs/` | Live-SERP content briefs (`NNN-<slug>.md`) before Pass B copy. |
| `.palsync/growth-runs/` | Backups (`NNN-before/`), protected values (`NNN-protected.json`), Lighthouse baselines. |
| `.palsync/growth-checklist.md` | Playbook checklist state; tick only with evidence and a date. Separate from the AuditHelm Playbook checklist, which agents read first and update as each step finishes (standing owner permission; read-only skills only read it); update both. |
| `.palsync/indexnow.json` | IndexNow key (`{key, keyLocation, createdAt}`); submit is owner-approved, production only. |
| `.palsync/growth-reports/YYYY-MM.md` | Monthly scorecards; every number names its source/period or `no data`. |
| `.palsync/growth-worksheets/<sheet-slug>.md` | Filled playbook sheets (one template section per skill). |
