# AGENTS.md — `pal-growth`

> `CLAUDE.md` is a symlink to this file. Edit `AGENTS.md` only.

## Purpose

`pal-growth` is a standalone, zero-touch SEO, CRO, competitor research, and web design overlay for [`contractpal/palsync`](https://github.com/contractpal/palsync) (`v0.30.0` baseline). It extends any `palsync` (CloudPiston PalBuilder) workspace without modifying or forking `palsync`. Full build spec: [`MASTER_PLAN.md`](MASTER_PLAN.md).

This repo has no build step, no runtime code, and no package manifest. It ships Markdown skills/templates plus one Bash installer that runs inside a *target* `palsync` workspace.

---

## Repo Layout

**Shipped deliverables (exactly 13 files):** `README.md`, `bin/install.sh` (`0755`), `skills/{seo-direction,growth-propose,growth-execute,growth-init,growth-measure,growth-export}/SKILL.md`, and `templates/{CLAUDE.growth.md,STRATEGY.template.md,PROPOSAL.template.md,BLUEPRINTS.md,PLAYBOOKS.md}`. Do not add shipped files without updating `MASTER_PLAN.md` and the verification script.

- `bin/install.sh` — idempotent installer, run from the target workspace root. Must stay portable (Linux + macOS, `set -euo pipefail`, `perl -0777` instead of GNU-only `sed -i`).
- `skills/<name>/SKILL.md` — the 6 custom skills, copied to the target's `.agents/skills/<name>/`.
- `templates/` — copied to the target's `.agents/growth-templates/`. `templates/CLAUDE.growth.md` is the managed block injected into the **target** workspace's `CLAUDE.md`; it is not this repo's `CLAUDE.md`.
- `MASTER_PLAN.md` — the build spec. `specs/MASTER_PLAN.md` is a relative symlink to `../MASTER_PLAN.md`; `specs/manifest.json` references it. Edit `MASTER_PLAN.md` only.
- `specs/NN-*.md` + `specs/manifest.json` — active build specs (32-42) and their status (see Spec Workflow). Specs 35-42 share the rules in `specs/COMMON_V4.md`. Specs 01-31 and the older runbooks are in `specs/archive/`; moved specs that a shipped file names stay in `specs/`.

---

## Checks

- Quick: `bash -n bin/install.sh` and `test -x bin/install.sh`. Each `SKILL.md` needs YAML frontmatter with `name` (equal to the directory name) and `description`.
- Full: the verification script in `specs/26-v3-verification.md` (Signs of Success). It runs a 2-pass `mktemp -d` sandbox install, which needs network access and `npx`.
- `shellcheck` is not installed on this machine.
- **Never run `bin/install.sh` from this repo root.** It writes a managed block into `./CLAUDE.md` with `perl -i`, which replaces the `CLAUDE.md` symlink with a regular file and corrupts these rules. Run it only in a temp sandbox.

## Spec Workflow

- `specs/manifest.json` sets `execution_order`, `retry_limit: 3`, and per-spec `status` (`passed` / `blocked`) and `attempts`. Each spec file has a matching `status` in its YAML header. See `specs/archive/CHAIN.md`, `specs/archive/CHAIN_V3.md`, and `specs/EVIDENCE_V3.md` for v3 runbooks and evidence.
- After 3 failed test-fix attempts, set `"status": "blocked"` and stop with the exact error.
- Commit each spec as `feat(spec-NN): <summary>`; other changes use plain Conventional Commits.

## Doc Sync

`README.md` lists every installed skill, template, env var (`PAL_GROWTH_PROVIDERS`, `PAL_GROWTH_DIR`), onboarding step, and sprint step. Update it when any of these change. Rule changes in `MASTER_PLAN.md` must also land in the affected `SKILL.md`/template files.

---

## Hard Constraints

- **Zero changes to `palsync`:** Never edit/fork `palsync` code or bundled skills. Reuse `palbuilder-frontend`, `palbuilder-seo`, and deterministic primitives (`audithelm`, `seoLocal`, `seoAudit`, `lighthouse`, `screenshot`, `preview`, `regression`, `completionGate`) untouched. Target-repo overrides live strictly in `CLAUDE.md` (`<!-- pal-growth:start -->` ... `<!-- pal-growth:end -->`).
- **Telemetry, profile & analytics limits:**
  - **Business profile rule:** Before any recommendation, read `.palsync/growth-profile.json`. If it is missing, ask the owner once for business type, sales motion, primary conversion, and market, write the file, and continue. The owner can change it at any time; re-read it on each run. Load only the matching section of `.agents/growth-templates/PLAYBOOKS.md` (`b2b-saas`, `local-service`, `ecommerce`, `professional-services`, `publisher`; `other` -> `generic`).
  - AuditHelm provides GSC (`audithelm_striking_distance` at most 25 top queries, 25 top pages, and 100 query/page pairs per period; not a full list; `audithelm_triage` top 10 + totals), audit findings and rule results (`audithelm_triage`: active findings only; `results[]` hides `healthy`/`not_applicable`; join by `reqId`; up to 5000 rows, no size guard; rule text from `audithelm_requirements`, cap 300), crawl inventory (`audithelm_crawl_pages`, per-URL facts `audithelm_page_facts`), and monthly DataForSEO snapshots (`audithelm_dataforseo`). On-demand search volume and keyword difficulty come from `audithelm_keyword_metrics` (Google Ads volume at state/city level; `null` volume means no or low data, never 0; keyword difficulty is country-level; cached 30 days; per-client monthly spend cap). New keyword ideas with real volume come from `audithelm_keyword_ideas` (`mode`: `seeds`, `site`, `competitor_ranked`, or `gap` = keywords a competitor ranks for and the client does not); shortlist the ideas, then get KD from `audithelm_keyword_metrics`. Use `web-research-mcp` for live SERP/competitor research; never fabricate KD or volume.
  - **Analytics rule:** Never add analytics or tracking tags or tools. Do not use third-party analytics data (for example GA4). The owner is building a first-party analytics source; use it only after its contract is recorded and the owner has configured it. Until then, measure with AuditHelm GSC, AuditHelm AI visibility data, and self-reported attribution answers the owner supplies, and state the gap. Never install or reference `ab-testing` or `conversion-tracking`.
  - **Measurement rule:** Every proposal carries a forecast and a success metric. `growth-measure` compares results after publish and appends one `Calibration` row per measured `Type` to the `Decision Log`. `## Tested Learnings` holds only measured verdicts.
  - **Learning loop rule:** `growth-propose` reads the latest `Calibration` rows and `## Tested Learnings`. It lowers `Confidence` by 1 (minimum 1) when the latest `Type` calibration shows `Y >= 3` and `X/Y < 50%`, and it never re-proposes a measured `loss` for the same change and page type without new evidence (`Learning applied:` cites it). `seo-direction` and `growth-execute` hard-stop when `STRATEGY.md -> Profile confirmedAt` is missing or differs from the profile `confirmedAt`. `growth-propose`, `seo-direction`, and `growth-init` Step 6 end with the read-only due reminder (`N proposals due for measurement: <ids>. Run /growth-measure.`).
- **No local rendering:** PalBuilder workflows/JEXL evaluate server-side. Visual/perf checks must run:
  `edit -> pal_push` (test instance, not prod) `-> preview / screenshot (1440px, 768px, 390px) / lighthouse`.
- **HITL workflow & write lanes (v3 lifecycle: `DRAFT` -> `APPROVED` -> `SHIPPED_TEST` -> `PUBLISHED` -> `MEASURED`; `off-site` and `tracker-task`: `DRAFT` -> `APPROVED` -> `OWNER_DONE` -> `MEASURED`; `DRAFT` or `APPROVED` -> `REJECTED` (terminal, with `Rejected Reason`)):**
  1. `seo-direction` writes `STRATEGY.md` (tiers from `PLAYBOOKS.md`, gaps, `Do-Not-Chase` filter, off-site & AI visibility, `Profile confirmedAt`). When the profile `confirmedAt` is newer than the stamp (or the stamp is missing), it re-scores Business Relevance for all clusters, including `do-not-chase` rows (free; no paid calls for them), moves rows across 60/100 in both directions, and logs each move.
  2. `growth-propose` is read-only on site code (`pages/`, `fragments/`, `styles/`, `workflows/`, `pal.json`) and writes scored, forecasted atomic `- **Status:** DRAFT` requests (`Type`: `template-update`, `tier1-page-optimize`, `tier2-page-refresh`, `new-page`, `tech-seo`, `cro-update`, `off-site`, `tracker-task`) to `proposals/NNN-<slug>.md`. Its `site-wide` and `audithelm` scopes seed proposals from `audithelm_triage` findings plus `audithelm_requirements`, filter and dedupe by `- **AuditHelm Finding:**`, and map each category to a `Type`. It never calls `audithelm_update_finding` (external write) and never exposes `audithelm` as a proposal `Type`. It treats `REJECTED` as closed and re-proposes a rejected target only with new evidence and `- **Supersedes:** <id>`. It hard-stops when `STRATEGY.md -> Profile confirmedAt` is missing or differs from the profile, applies the `Calibration` and `## Tested Learnings` rules, and ends with the read-only due reminder.
  3. `growth-execute` runs only on on-site proposals whose `**Status:**` value is `APPROVED` (never `off-site`, `tracker-task`, or `REJECTED`) when every `Depends on:` proposal is `SHIPPED_TEST`, `PUBLISHED`, `MEASURED`, or `OWNER_DONE` and the `Profile confirmedAt` stamp matches. It backs up `Scoped Files` to `.palsync/growth-runs/NNN-before/`, records a Lighthouse baseline, runs sequential **SEO -> Copy -> Design** lanes (No-Clobber rule) with at most 3 attempts per gate (the 3rd failure restores the backup and keeps `APPROVED`), verifies on the test instance, and records `- **Status:** SHIPPED_TEST`.
  4. `growth-measure` checks `SHIPPED_TEST` / `PUBLISHED` / `OWNER_DONE` proposals after `Measure After` (default 28 days), ignores `REJECTED`, verifies the live production title, meta description, canonical, and `H1` against `NNN-protected.json` before the measurement clock starts, assigns `win` / `neutral` / `loss` / `inconclusive`, sets `- **Status:** MEASURED`, writes confirmed wins/losses to `## Tested Learnings`, appends one `Calibration` row per measured `Type` to the `Decision Log`, requires the AI snapshot date on or after `Published:` (else `no data: AI snapshot <date> predates publish` and `inconclusive`), and on a `loss` writes a new DRAFT revert proposal (`- **Reverts:** <id>`) in `proposals/`.
- **3-level scaling & pruned skills:** Scale via Level 1 (design system), Level 2 (templates via impact context), and Level 3 (80/20 Tier 1–3 URLs). `bin/install.sh` installs `impeccable` (pruning `live*`, `generate*`, `craft*`, `*native*` refs and `routing.md` lines) and 10 `coreyhaines31/marketingskills` skills (`product-marketing`, `cro`, `copywriting`, `copy-editing`, `competitor-profiling`, `competitors`, `content-strategy`, `link-building`, `directory-submissions`, `free-tools`; pruning GA4, analytics/tracking setup, `ab-testing`, and `conversion-tracking` references, and excluding `ai-seo`, `seo-audit`, `schema`, `programmatic-seo`).
- **Context boundaries (anti-drift):** `PRODUCT.md`/`DESIGN.md` (tokens/patterns/tone only) · `.agents/product-marketing.md` (ICP, pricing, proof, VoC, `## Tested Learnings` from measured outcomes only) · `.agents/competitors/<slug>.md` (dated dossiers, `<90d` before comparisons) · `.agents/competitors/landscape-YYYY-MM-DD.md` (cross-competitor landscape report) · `STRATEGY.md` (tiers, `Do-Not-Chase`, gaps, cannibalization, backlog, `Decision Log`) · `.palsync/growth-profile.json` (business profile) · `PLAYBOOKS.md` (evidence per business type) · `.palsync/growth-keywords.json` (paid keyword results, 90d reuse) · `.palsync/growth-ignored-findings.json` (disproved AuditHelm findings, 90-day recheck) · `.palsync/growth-briefs/` (content briefs) · `.palsync/growth-data/` (raw tool output; `gsc-<period.end>.json` wide GSC history snapshots, while filtered pulls like `gsc-<period.end>-pos1-7.json` are never history) · `.palsync/growth-runs/` (no-clobber snapshots, `NNN-before/` backups, Lighthouse baselines).

---

## `palsync` Coexistence & Conventions

- **Skill & rules layout:** `palsync` loads `.claude/skills/<name>/SKILL.md` for Claude Code and `.agents/skills/<name>/SKILL.md` for `AGENTS.md` agents (`codex`, `pi`, `opencode`, `gemini`, `cursor`, `copilot`, `antigravity`). `bin/install.sh` installs skills to `.agents/skills/` with `.claude/skills/` symlinks and templates to `.agents/growth-templates/` (default `PAL_GROWTH_PROVIDERS=claude,codex,pi`). `palsync`'s `pruneSkills()` only prunes its own owned skill names, and leaves content outside its `AGENTS.md` managed block untouched. Companion state belongs in `.palsync/`; cross-session notes in `BACKLOG.md`.
- **Authoring & runtime rules:** Use progressive disclosure (`SKILL.md` YAML frontmatter `name` + concise `description`), prefer deterministic CLI/MCP checks over guessing, and never leak secrets (`request_secret` with `delivery: "file"` or keychain/hidden prompts). Never run `palsync` sync/server commands from bash (`push`/`pull`/`status`/`validate`/`test`, or `pkill`/`kill` on `palsync`) — use `pal_*` MCP tools; offline helpers (`palsync seo ...`, `palsync audithelm ...`, `palsync verify`, `palsync doctor`) are safe.
- **Reusable `palsync` surface:** Skills (`palbuilder-frontend`, `palbuilder-seo`, `audithelm-init`, `seo-triage`, `seo-striking`, `seo-fix`, `seo-geo`, `seo-verify`, `seo-autofix`, `shared/references/{seo-rules.md,seo-autofix-classes.md}`) and MCP tools (`pal_*`, `audithelm_*`).
