# AGENTS.md — `pal-growth`

> `CLAUDE.md` is a symlink to this file. Edit `AGENTS.md` only.

## Purpose

`pal-growth` is a standalone, zero-touch SEO, CRO, competitor research, and web design overlay for [`contractpal/palsync`](https://github.com/contractpal/palsync) (`v0.30.0` baseline). It extends any `palsync` (CloudPiston PalBuilder) workspace without modifying or forking `palsync`. Full build spec: [`MASTER_PLAN.md`](MASTER_PLAN.md).

This repo has no build step, no runtime code, and no package manifest. It ships Markdown skills/templates plus one Bash installer that runs inside a *target* `palsync` workspace.

---

## Repo Layout

**Shipped deliverables (exactly 10 files):** `README.md`, `bin/install.sh` (`0755`), `skills/{seo-direction,growth-propose,growth-execute,growth-init}/SKILL.md`, and `templates/{CLAUDE.growth.md,STRATEGY.template.md,PROPOSAL.template.md,BLUEPRINTS.md}`. Do not add shipped files without updating `MASTER_PLAN.md` and the spec 03 verification script.

- `bin/install.sh` — idempotent installer, run from the target workspace root. Must stay portable (Linux + macOS, `set -euo pipefail`, `perl -0777` instead of GNU-only `sed -i`).
- `skills/<name>/SKILL.md` — the 4 custom skills, copied to the target's `.agents/skills/<name>/`.
- `templates/` — copied to the target's `.agents/growth-templates/`. `templates/CLAUDE.growth.md` is the managed block injected into the **target** workspace's `CLAUDE.md`; it is not this repo's `CLAUDE.md`.
- `MASTER_PLAN.md` and `specs/MASTER_PLAN.md` — identical copies of the build spec. `specs/manifest.json` references `specs/MASTER_PLAN.md`. Change both together.
- `specs/NN-*.md` + `specs/manifest.json` — build specs and their status (see Spec Workflow).

---

## Checks

- Quick: `bash -n bin/install.sh` and `test -x bin/install.sh`. Each `SKILL.md` needs YAML frontmatter with `name` (equal to the directory name) and `description`.
- Full: the verification script in `specs/03-installer-readme-and-verification.md` (Signs of Success). It runs a 2-pass `mktemp -d` sandbox install, which needs network access and `npx`.
- `shellcheck` is not installed on this machine.
- **Never run `bin/install.sh` from this repo root.** It writes a managed block into `./CLAUDE.md` with `perl -i`, which replaces the `CLAUDE.md` symlink with a regular file and corrupts these rules. Run it only in a temp sandbox.

## Spec Workflow

- `specs/manifest.json` sets `execution_order`, `retry_limit: 3`, and per-spec `status` (`passed` / `blocked`) and `attempts`. Each spec file has a matching `status` in its YAML header.
- After 3 failed test-fix attempts, set `"status": "blocked"` and stop with the exact error.
- Commit each spec as `feat(spec-NN): <summary>`; other changes use plain Conventional Commits.

## Doc Sync

`README.md` lists every installed skill, template, env var (`PAL_GROWTH_PROVIDERS`, `PAL_GROWTH_DIR`), onboarding step, and sprint step. Update it when any of these change. Rule changes in `MASTER_PLAN.md` must also land in the affected `SKILL.md`/template files.

---

## Hard Constraints

- **Zero changes to `palsync`:** Never edit/fork `palsync` code or bundled skills. Reuse `palbuilder-frontend`, `palbuilder-seo`, and deterministic primitives (`audithelm`, `seoLocal`, `seoAudit`, `lighthouse`, `screenshot`, `preview`, `regression`, `completionGate`) untouched. Target-repo overrides live strictly in `CLAUDE.md` (`<!-- pal-growth:start -->` ... `<!-- pal-growth:end -->`).
- **Telemetry & analytics limits:**
  - AuditHelm provides GSC (`audithelm_striking_distance` full query list, `audithelm_triage` top 10 + totals), crawl inventory (`audithelm_crawl_pages`, per-URL facts `audithelm_page_facts`), and monthly DataForSEO snapshots (`audithelm_dataforseo`). On-demand search volume and keyword difficulty come from `audithelm_keyword_metrics` (Google Ads volume at state/city level; `null` volume means no or low data, never 0; keyword difficulty is country-level; cached 30 days; per-client monthly spend cap). New keyword ideas with real volume come from `audithelm_keyword_ideas` (`mode`: `seeds`, `site`, `competitor_ranked`, or `gap` = keywords a competitor ranks for and the client does not); shortlist the ideas, then get KD from `audithelm_keyword_metrics`. Use `web-research-mcp` for live SERP/competitor research; never fabricate KD or volume.
  - Never add analytics tags or tools. If the site already has an analytics tag (for example GA4), do not use its data; AuditHelm and `web-research-mcp` are the only data sources. Never install or reference `ab-testing` or `conversion-tracking`.
- **No local rendering:** PalBuilder workflows/JEXL evaluate server-side. Visual/perf checks must run:
  `edit -> pal_push` (test instance, not prod) `-> preview / screenshot (1440px, 768px, 390px) / lighthouse`.
- **2-stage HITL workflow & write lanes:**
  1. `seo-direction` writes `STRATEGY.md` (tiers, gaps, `Do-Not-Chase` filter).
  2. `growth-propose` is read-only on site code (`pages/`, `fragments/`, `styles/`, `workflows/`, `pal.json`) and writes atomic `- **Status:** DRAFT` requests to `proposals/NNN-<slug>.md`.
  3. `growth-execute` runs only on proposals whose `**Status:**` value is `APPROVED` in sequential **SEO -> Copy -> Design** lanes (No-Clobber rule), verifies on the test instance, and records `- **Status:** SHIPPED_TEST`.
- **3-level scaling & pruned skills:** Scale via Level 1 (design system), Level 2 (templates via impact context), and Level 3 (80/20 Tier 1–3 URLs). `bin/install.sh` installs `impeccable` (pruning `live*`, `generate*`, `craft*`, `*native*` refs and `routing.md` lines) and 6 `coreyhaines31/marketingskills` skills (`product-marketing`, `cro`, `copywriting`, `copy-editing`, `competitor-profiling`, `competitors`).
- **Context boundaries (anti-drift):** `PRODUCT.md`/`DESIGN.md` (tokens/patterns/tone only) · `.agents/product-marketing.md` (ICP, pricing, proof, VoC, `## Tested Learnings`) · `.agents/competitors/<slug>.md` (dated dossiers, `<90d` before comparisons) · `STRATEGY.md` (tiers, `Do-Not-Chase`, gaps, cannibalization, backlog, `Decision Log`).

---

## `palsync` Coexistence & Conventions

- **Skill & rules layout:** `palsync` loads `.claude/skills/<name>/SKILL.md` for Claude Code and `.agents/skills/<name>/SKILL.md` for `AGENTS.md` agents (`codex`, `pi`, `opencode`, `gemini`, `cursor`, `copilot`, `antigravity`). `bin/install.sh` installs skills to `.agents/skills/` with `.claude/skills/` symlinks and templates to `.agents/growth-templates/` (default `PAL_GROWTH_PROVIDERS=claude,codex,pi`). `palsync`'s `pruneSkills()` only prunes its own owned skill names, and leaves content outside its `AGENTS.md` managed block untouched. Companion state belongs in `.palsync/`; cross-session notes in `BACKLOG.md`.
- **Authoring & runtime rules:** Use progressive disclosure (`SKILL.md` YAML frontmatter `name` + concise `description`), prefer deterministic CLI/MCP checks over guessing, and never leak secrets (`request_secret` with `delivery: "file"` or keychain/hidden prompts). Never run `palsync` sync/server commands from bash (`push`/`pull`/`status`/`validate`/`test`, or `pkill`/`kill` on `palsync`) — use `pal_*` MCP tools; offline helpers (`palsync seo ...`, `palsync audithelm ...`, `palsync verify`, `palsync doctor`) are safe.
- **Reusable `palsync` surface:** Skills (`palbuilder-frontend`, `palbuilder-seo`, `audithelm-init`, `seo-triage`, `seo-striking`, `seo-fix`, `seo-geo`, `seo-verify`, `seo-autofix`, `shared/references/{seo-rules.md,seo-autofix-classes.md}`) and MCP tools (`pal_*`, `audithelm_*`).
