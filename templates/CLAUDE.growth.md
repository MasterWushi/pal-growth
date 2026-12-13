<!-- pal-growth:start -->
# pal-growth Workspace Rules

These rules extend `palsync` for SEO, CRO, and design; details live in skills.

## Hard rules

- **Goal:** Every proposal must raise search clicks or conversions from those clicks.
- **Zero-touch `palsync`:** Never edit or fork `palsync`; overrides live only here. For `palbuilder-frontend`, ignore `ui-replicate` and `anti-slop.md`; use `impeccable`. Filter every keyword-targeted `pal-growth` `seo-*` query and URL through `STRATEGY.md` -> `Do-Not-Chase`.
- **No sync from bash:** Never run `palsync` `push`, `pull`, `status`, `validate`, `test`, or `pkill`/`kill` from bash. Use `pal_*` MCP tools. Offline helpers (`pal-growth seo` (including `seo audit`), `palsync preview`, `palsync screenshot`, `palsync regression`) allowed.
- **No local rendering:** PalBuilder renders server-side. Verify unpublished changes only on the test instance (`pal_push`, then `preview` / `screenshot` / `pal_seo_audit`) at 1440px, 768px, and 390px.
- **Analytics rule:** Never add analytics or tracking tags or tools. Do not use third-party analytics (for example GA4). Never install or reference `ab-testing` or `conversion-tracking`. Until owner configures a first-party source, use AuditHelm GSC/AI data and owner self-reported attribution; state the gap.
- **No fabricated data:** Never invent keyword difficulty, search volume, or AI metrics. Difficulty and volume come only from `audithelm_keyword_metrics`/`audithelm_keyword_ideas`; AI metrics only from AuditHelm. Otherwise: `no data`.
- **No `/impeccable live` or `/impeccable generate`.**
- Where this block and palsync's block disagree (for example `ui-replicate`), this block wins.

## Context files

Keep each file within scope:

- `PRODUCT.md`, `DESIGN.md`: brand tone, tokens, typography, component patterns only. No pricing, offers, or competitor claims.
- `.agents/product-marketing.md`: ICP, offers, pricing, verified proof, VoC objections, competitors, `## Tested Learnings` (measured only).
- `.agents/competitors/<slug>.md`: dated dossiers with source URLs (`<90d` before comparisons). `.agents/competitors/landscape-YYYY-MM-DD.md`: landscape report.
- `STRATEGY.md`: tiers, `Do-Not-Chase`, gaps, cannibalization, backlog, `Decision Log`, `Profile confirmedAt`.
- `.palsync/growth-profile.json`: business profile. Read before recommendations; run `growth-init` if missing. Load the matching `.agents/growth-templates/PLAYBOOKS.md` section plus `## All Business Types` (`other` -> `generic`).
- `.palsync/growth-data/`: raw payloads (`gsc-<period.end>.json` wide history; filtered pulls are not history). `.palsync/growth-briefs/`: content briefs. `.palsync/growth-ignored-findings.json`: disproved findings (90d). `.palsync/growth-runs/`: backups, baselines, snapshots. `.palsync/growth-checklist.md`: playbook checklist state; tick items only with evidence.

## Workflow

Make no growth edit to site code (`pages/`, `fragments/`, `styles/`, `workflows/`, `scripts/`, `pal.json`) without an `APPROVED` proposal in `proposals/NNN-<slug>.md`, and never delete proposals by hand (use `REJECTED` or `growth-propose delete NNN`). Route work through skills:

`growth-init` (setup) -> `seo-direction` (strategy) -> `growth-propose` (`DRAFT` proposals, read-only on site code) -> owner approves -> `growth-execute` (`SHIPPED_TEST`; sole runner of `seo-fix`/`seo-autofix`, sole `audithelm_update_finding` caller, only for `- **AuditHelm Finding:**` ids: `In progress` plus notes, always with `proposalId`) -> owner publishes (`PUBLISHED`) -> `growth-measure` (`MEASURED`). `growth-export` writes a tracker import sheet; `growth-report` writes monthly scorecard to `.palsync/growth-reports/`. `off-site` and `tracker-task` work goes `OWNER_DONE` -> `MEASURED`. `REJECTED` is terminal.
<!-- pal-growth:end -->
