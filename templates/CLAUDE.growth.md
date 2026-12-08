<!-- pal-growth:start -->
# pal-growth Workspace Rules

These rules extend `palsync` for SEO, CRO, competitor research, and web design. Skill details live in the skills; this block holds only the rules that apply on every turn.

## Hard rules

- **Goal:** Every proposal must raise search clicks or conversions from those clicks.
- **Zero-touch `palsync`:** Never edit or fork `palsync` code or bundled skills. Overrides live only in this block. For `palbuilder-frontend` work, ignore `ui-replicate` and `anti-slop.md`; use `impeccable` for design. Filter every `palsync` `seo-*` skill query and URL through `STRATEGY.md` -> `Do-Not-Chase`.
- **No sync from bash:** Never run `palsync` `push`, `pull`, `status`, `validate`, `test`, or `pkill`/`kill` from bash. Use `pal_*` MCP tools. Offline helpers (`palsync seo`, `preview`, `lighthouse`, `screenshot`, `regression`) are allowed.
- **No local rendering:** PalBuilder renders server-side. Verify only on the test instance (`pal_push`, then `preview` / `screenshot` / `lighthouse`), never on production.
- **Analytics rule:** Never add analytics or tracking tags or tools. Do not use third-party analytics data (for example GA4). Never install or reference `ab-testing` or `conversion-tracking`. Until the owner configures a first-party source, measure with AuditHelm GSC, AuditHelm AI visibility data, and owner self-reported attribution, and state the gap.
- **No fabricated data:** Never invent keyword difficulty, search volume, or AI metrics. Use `audithelm_keyword_metrics`, `audithelm_keyword_ideas`, or `web-research-mcp`, or write `no data`.
- **No `/impeccable live` or `/impeccable generate`.**

## Context files

Keep each file within its scope:

- `PRODUCT.md`, `DESIGN.md`: brand tone, tokens, typography, component patterns only. No pricing, offers, or competitor claims.
- `.agents/product-marketing.md`: ICP, offers, pricing, verified proof, VoC objections, competitors, `## Tested Learnings` (measured outcomes only).
- `.agents/competitors/<slug>.md`: dated dossiers with source URLs. Must be under 90 days old before any comparison work.
- `STRATEGY.md`: tiers, `Do-Not-Chase`, gaps, cannibalization, backlog, `Decision Log`, `Profile confirmedAt`.
- `.palsync/growth-profile.json`: business profile. Read it before any recommendation. If it is missing, run `growth-init`. Load only the matching section of `.agents/growth-templates/PLAYBOOKS.md` (`other` -> `generic`).
- `.palsync/growth-data/`: raw tool output. `.palsync/growth-runs/`: backups, baselines, snapshots.

## Workflow

Make no growth edit to site code (`pages/`, `fragments/`, `styles/`, `workflows/`, `pal.json`) without an `APPROVED` proposal in `proposals/NNN-<slug>.md`, and never delete proposals by hand (use `REJECTED` or `growth-propose delete NNN`). Route work through the skills:

`growth-init` (setup) -> `seo-direction` (strategy) -> `growth-propose` (`DRAFT` proposals, read-only on site code) -> owner approves -> `growth-execute` (`SHIPPED_TEST`) -> owner publishes (`PUBLISHED`) -> `growth-measure` (`MEASURED`). `growth-export` writes a Project Tracker import sheet for `DRAFT` proposals. `off-site` and `tracker-task` work goes `OWNER_DONE` -> `MEASURED`. `REJECTED` is terminal.
<!-- pal-growth:end -->
