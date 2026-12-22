<!-- pal-growth:start -->
# pal-growth Rules

## Hard rules

- **Goal:** Every proposal must raise search clicks or their conversions.
- **Zero-touch `palsync`:** Never edit or fork `palsync`; overrides live only here. For `palbuilder-frontend`, ignore `ui-replicate` and `anti-slop.md`; use `impeccable`. Filter every keyword-targeted query and URL through `STRATEGY.md` -> `Do-Not-Chase`.
- **No sync from bash:** Never run `palsync` `push`, `pull`, `status`, `validate`, `test`, or `pkill`/`kill`. Use `pal_*` MCP tools. Allowed offline: `pal-growth seo`, `palsync preview`/`screenshot`/`regression`.
- **No local rendering:** Verify unpublished changes only on the test instance (`pal_push`, then `preview`/`screenshot`/`pal_seo_audit`) at 1440px, 768px, 390px.
- **Analytics rule:** Never add analytics or tracking tags or tools, use third-party analytics (GA4), or install or reference `ab-testing` or `conversion-tracking`. Until a first-party source exists, use AuditHelm GSC/AI data and owner-reported attribution; state the gap.
- **No fabricated data:** Never invent metrics. Keyword difficulty and volume come only from `audithelm_keyword_metrics`/`audithelm_keyword_ideas`; AI metrics only from AuditHelm. Otherwise: `no data`.
- **No `/impeccable live` or `/impeccable generate`.**
- If palsync's block disagrees, this block wins.

## Context files

- `PRODUCT.md`, `DESIGN.md`: brand tone, tokens, typography, components only. No pricing, offers, or competitor claims.
- `.agents/product-marketing.md`: ICP, offers, pricing, verified proof, VoC objections, competitors, `## Tested Learnings` (measured only).
- `.agents/competitors/<slug>.md`: dated dossiers with source URLs (`<90d` before comparisons). `.agents/competitors/landscape-YYYY-MM-DD.md`: landscape report.
- `STRATEGY.md`: tiers, `Do-Not-Chase`, gaps, cannibalization, backlog, `Decision Log`, `Profile confirmedAt`.
- `.palsync/growth-profile.json`: read before recommendations; run `growth-init` if missing. Load matching `.agents/growth-templates/PLAYBOOKS.md` section plus `## All Business Types` (`other` -> `generic`).
- `.palsync/growth-data/`: raw payloads (`gsc-<period.end>.json` wide history; filtered pulls are not history). `.palsync/growth-briefs/`: content briefs. `.palsync/growth-ignored-findings.json`: disproved findings (90d). `.palsync/growth-runs/`: backups, baselines, snapshots.

## Playbook checklist

Start growth/SEO work with `audithelm_checklist`; take the next open steps. Except in read-only skills, update items (`audithelm_set_checklist_item`) without asking when each step finishes or facts change, not at the end. `done` needs proof of "Done when", never inspection alone; owner-only items and confirmations stay with the owner. Put what the step asks for in `notes`: read, merge, write. `.palsync/growth-checklist.md` is separate: update both. Before writing, read `AuditHelm Playbook checklist` in `.agents/skills/palbuilder-seo/references/seo-rules.md`.

## Workflow

Make no growth edit to site code (`pages/`, `fragments/`, `styles/`, `workflows/`, `scripts/`, `pal.json`) without an `APPROVED` proposal in `proposals/NNN-<slug>.md`, and never delete proposals by hand (use `REJECTED` or `growth-propose delete NNN`). Route work through skills:

`growth-init` (setup) -> `seo-direction` (strategy) -> `growth-propose` (`DRAFT` proposals, read-only on site code) -> owner approves -> `growth-execute` (`SHIPPED_TEST`; sole runner of `seo-fix`/`seo-autofix`, sole `audithelm_update_finding` caller, only for `- **AuditHelm Finding:**` ids: `In progress` plus notes, always with `proposalId`) -> owner publishes (`PUBLISHED`) -> `growth-measure` (`MEASURED`). `growth-export`: tracker import sheet. `growth-report`: monthly scorecard in `.palsync/growth-reports/`. `off-site` and `tracker-task` work goes `OWNER_DONE` -> `MEASURED`. `REJECTED` is terminal.
<!-- pal-growth:end -->
