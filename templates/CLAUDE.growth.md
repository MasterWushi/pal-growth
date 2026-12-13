<!-- pal-growth:start -->
# pal-growth Workspace Rules

These rules extend `palsync` for SEO, CRO, and design; details live in skills.

## Hard rules

- **Goal:** Every proposal must raise search clicks or conversions from those clicks.
- **Zero-touch `palsync`:** Never edit or fork `palsync` code or bundled skills; overrides live only here. For `palbuilder-frontend` work, ignore `ui-replicate` and `anti-slop.md`; use `impeccable`. Filter every `pal-growth` `seo-*` query and URL through `STRATEGY.md` -> `Do-Not-Chase`.
- **No sync from bash:** Never run `palsync` `push`, `pull`, `status`, `validate`, `test`, or `pkill`/`kill` from bash. Use `pal_*` MCP tools. Offline helpers (`pal-growth seo` (including `seo audit`), `palsync preview`, `palsync screenshot`, `palsync regression`) are allowed.
- **No local rendering:** PalBuilder renders server-side. Verify only on the test instance (`pal_push`, then `preview` / `screenshot` / `pal_seo_audit`), never on production.
- **Analytics rule:** Never add analytics or tracking tags or tools. Do not use third-party analytics data (for example GA4). Never install or reference `ab-testing` or `conversion-tracking`. Until the owner configures a first-party source, measure with AuditHelm GSC, AuditHelm AI visibility data, and owner self-reported attribution, and state the gap.
- **No fabricated data:** Never invent keyword difficulty, search volume, or AI metrics. Difficulty and volume come only from `audithelm_keyword_metrics`/`audithelm_keyword_ideas`; AI metrics only from AuditHelm. Otherwise write `no data`.
- **No `/impeccable live` or `/impeccable generate`.**

## Context files

Keep each file within its scope:

- `PRODUCT.md`, `DESIGN.md`: brand tone, tokens, typography, component patterns only. No pricing, offers, or competitor claims.
- `.agents/product-marketing.md`: ICP, offers, pricing, verified proof, VoC objections, competitors, `## Tested Learnings` (measured outcomes only).
- `.agents/competitors/<slug>.md`: dated dossiers with source URLs (`<90d` before comparisons). `.agents/competitors/landscape-YYYY-MM-DD.md`: cross-competitor landscape report.
- `STRATEGY.md`: tiers, `Do-Not-Chase`, gaps, cannibalization, backlog, `Decision Log`, `Profile confirmedAt`.
- `.palsync/growth-profile.json`: business profile. Read before any recommendation; run `growth-init` if missing. Load only the matching `.agents/growth-templates/PLAYBOOKS.md` section (`other` -> `generic`).
- `.palsync/growth-data/`: raw payloads (`gsc-<period.end>.json` wide history snapshots; filtered pulls are not history). `.palsync/growth-briefs/`: content briefs. `.palsync/growth-ignored-findings.json`: disproved findings (90d). `.palsync/growth-runs/`: backups, baselines, snapshots. `.palsync/growth-checklist.md`: playbook checklist state; tick an item only with evidence.

## Workflow

Make no growth edit to site code (`pages/`, `fragments/`, `styles/`, `workflows/`, `scripts/`, `pal.json`) without an `APPROVED` proposal in `proposals/NNN-<slug>.md`, and never delete proposals by hand (use `REJECTED` or `growth-propose delete NNN`). Route work through the skills:

`growth-init` (setup) -> `seo-direction` (strategy) -> `growth-propose` (`DRAFT` proposals, read-only on site code) -> owner approves -> `growth-execute` (`SHIPPED_TEST`; sole runner of `seo-fix`/`seo-autofix` and sole `audithelm_update_finding` caller, only for `- **AuditHelm Finding:**` ids: `In progress` plus notes, always with `proposalId`) -> owner publishes (`PUBLISHED`) -> `growth-measure` (`MEASURED`). `growth-export` writes a tracker import sheet; `growth-report` writes the monthly scorecard to `.palsync/growth-reports/`. `off-site` and `tracker-task` work goes `OWNER_DONE` -> `MEASURED`. `REJECTED` is terminal.
<!-- pal-growth:end -->
