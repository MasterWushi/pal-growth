# AGENTS.md — `pal-growth`

## Purpose

`pal-growth` is a standalone, zero-touch SEO, CRO, competitor research, and web design overlay for [`contractpal/palsync`](https://github.com/contractpal/palsync) (`v0.30.0` baseline). It extends any `palsync` (CloudPiston PalBuilder) workspace without modifying or forking `palsync`. Full build spec: [`MASTER_PLAN.md`](MASTER_PLAN.md).

**Target repo structure (9 files):** `README.md`, `bin/install.sh` (`0755`), `skills/{seo-direction,growth-propose,growth-execute}/SKILL.md`, and `templates/{CLAUDE.growth.md,STRATEGY.template.md,PROPOSAL.template.md,BLUEPRINTS.md}`.

---

## Hard Constraints

- **Zero changes to `palsync`:** Never edit/fork `palsync` code or bundled skills. Reuse `palbuilder-frontend`, `palbuilder-seo`, and deterministic primitives (`audithelm`, `seoLocal`, `seoAudit`, `lighthouse`, `screenshot`, `preview`, `regression`, `completionGate`) untouched. Target-repo overrides live strictly in `CLAUDE.md` (`<!-- pal-growth:start -->` ... `<!-- pal-growth:end -->`).
- **Telemetry & analytics limits:**
  - AuditHelm provides GSC (`queryPages`), `getCrawlPages`, and monthly DataForSEO snapshots only — **no** on-demand `keyword_difficulty`, `search_volume`, or `domain_intersection`. Use `web-research-mcp` for live SERP/competitor research; never fabricate KD or volume.
  - Assume no GA4, PostHog, or A/B APIs; never install or reference `ab-testing` or `conversion-tracking`.
- **No local rendering:** PalBuilder workflows/JEXL evaluate server-side. Visual/perf checks must run:
  `edit -> pal_push` (test instance, not prod) `-> preview / screenshot (1440px, 768px, 390px) / lighthouse`.
- **2-stage HITL workflow & write lanes:**
  1. `seo-direction` writes `STRATEGY.md` (tiers, gaps, `Do-Not-Chase` filter).
  2. `growth-propose` is read-only on site code (`pages/`, `fragments/`, `styles/`, `workflows/`, `pal.json`) and writes atomic `Status: DRAFT` requests to `proposals/NNN-<slug>.md`.
  3. `growth-execute` runs only on `Status: APPROVED` proposals in sequential **SEO -> Copy -> Design** lanes (No-Clobber rule), verifies on the test instance, and records `Status: SHIPPED_TEST`.
- **3-level scaling & pruned skills:** Scale via Level 1 (design system), Level 2 (templates via impact context), and Level 3 (80/20 Tier 1–3 URLs). `bin/install.sh` installs `impeccable` (pruning `live*`, `generate*`, `craft*`, `*native*` refs and `routing.md` lines) and 6 `coreyhaines31/marketingskills` skills (`product-marketing`, `cro`, `copywriting`, `copy-editing`, `competitor-profiling`, `competitors`).
- **Context boundaries (anti-drift):** `PRODUCT.md`/`DESIGN.md` (tokens/patterns/tone only) · `.agents/product-marketing.md` (ICP, pricing, proof, VoC, `## Tested Learnings`) · `.agents/competitors/<slug>.md` (dated dossiers, `<90d` before comparisons) · `STRATEGY.md` (tiers, `Do-Not-Chase`, gaps, cannibalization, backlog, `Decision Log`).

---

## `palsync` Coexistence & Conventions

- **Skill & rules layout:** `palsync` loads `.claude/skills/<name>/SKILL.md` for Claude Code and `.agents/skills/<name>/SKILL.md` for `AGENTS.md` agents (`codex`, `pi`, `opencode`, `gemini`, `cursor`, `copilot`, `antigravity`). `bin/install.sh` installs skills to `.agents/skills/` with `.claude/skills/` symlinks and templates to `.agents/growth-templates/` (default `PAL_GROWTH_PROVIDERS=claude,codex,pi`). `palsync`'s `pruneSkills()` only prunes its own owned skill names, and leaves content outside its `AGENTS.md` managed block untouched. Companion state belongs in `.palsync/`; cross-session notes in `BACKLOG.md`.
- **Authoring & runtime rules:** Use progressive disclosure (`SKILL.md` YAML frontmatter `name` + concise `description`), prefer deterministic CLI/MCP checks over guessing, and never leak secrets (`request_secret` with `delivery: "file"` or keychain/hidden prompts). Never run `palsync` sync/server commands from bash (`push`/`pull`/`status`/`validate`/`test`, or `pkill`/`kill` on `palsync`) — use `pal_*` MCP tools; offline helpers (`palsync seo ...`, `palsync audithelm ...`, `palsync verify`, `palsync doctor`) are safe.
- **Reusable `palsync` surface:** Skills (`palbuilder-frontend`, `palbuilder-seo`, `audithelm-init`, `seo-triage`, `seo-striking`, `seo-fix`, `seo-geo`, `seo-verify`, `seo-autofix`, `shared/references/{seo-rules.md,seo-autofix-classes.md}`) and MCP tools (`pal_*`, `audithelm_*`).
