# AGENTS.md — `pal-growth`

> `CLAUDE.md` is a symlink to this file. Edit `AGENTS.md` only.

## Hard Limits

These are the only absolute rules in this file. Everything else is a normal instruction.

- **Never run `bin/install.sh` from this repo root.** It rewrites `./CLAUDE.md` with `perl -i`, replaces the symlink with a regular file, and corrupts these rules. Run it only in a `mktemp -d` sandbox.
- **Never edit or fork `palsync`** code or its bundled skills (see Palsync Boundary).
- **Never add analytics or tracking tags or tools**, never use third-party analytics data (for example GA4), and never install or reference `ab-testing` or `conversion-tracking`.
- **Never delete a test, weaken an assertion, or mock the unit under test** to get green.
- **Never run `palsync` sync/server commands from Bash** (`push`, `pull`, `status`, `validate`, `test`, or `pkill`/`kill` on `palsync`). Use the `pal_*` MCP tools. Offline helpers are safe: `pal-growth seo ...`, `pal-growth seo-audit`, `pal-growth audithelm ...`, `palsync verify`, `palsync doctor`.

## Purpose

`pal-growth` is a standalone overlay for [`contractpal/palsync`](https://github.com/contractpal/palsync) workspaces (CloudPiston PalBuilder sites). It adds SEO, conversion, competitor research, and web design workflows without changes to `palsync`. It also ships the SEO/AuditHelm runtime: the `pal-growth-mcp` MCP server and the `pal-growth` CLI, as an npm package pinned to a palsync git ref.

This repo is a normal Git repo, not a PalSync workspace. Plain CommonJS, Node >= 20, no build step.

**Sources of truth:** [`MASTER_PLAN.md`](MASTER_PLAN.md) holds the product rules (§1 Hard Constraints, §3 per-file requirements). The skills under `skills/` hold the workflow details. `specs/manifest.json` lists what each spec added. When this file and `MASTER_PLAN.md` disagree on a product rule, `MASTER_PLAN.md` wins; fix this file.

## Glossary

- **AuditHelm**: the external SEO audit service; its `audithelm_*` MCP tools give Search Console data, audit findings, crawl data, and keyword data.
- **GSC**: Google Search Console (search clicks, impressions, positions).
- **KD**: keyword difficulty (how hard it is to rank for a keyword).
- **SERP**: search engine results page.
- **CRO**: conversion rate optimization (more visitors take the main action, such as a sign-up).
- **HITL**: human in the loop (the owner approves each change before it ships).
- **ICP**: ideal customer profile. **VoC**: voice of customer (real customer words).
- **JEXL**: the expression language PalBuilder evaluates on the server.

## Repo Layout

Shipped (`package.json -> files`): `bin/`, `src/`, `skills/`, `templates/`, `README.md`. Do not add shipped files without updating `MASTER_PLAN.md` and `README.md`.

- `bin/install.sh` (`0755`): idempotent installer, run from a *target* workspace root. Keep it portable (Linux + macOS, `set -euo pipefail`, `perl -0777` instead of GNU-only `sed -i`). It registers `pal-growth-mcp` by merging into `.mcp.json` (Claude), `.codex/config.toml` (Codex), and `.pi/mcp.json` (Pi) per `PAL_GROWTH_PROVIDERS`. It must keep every other server entry, palsync's included.
- `bin/pal-growth.js`, `bin/pal-growth-mcp.js`: CLI and MCP entry points.
- `src/core/`, `src/mcp/`, `src/cli/`: the runtime. Keep its interfaces stable: tool names, keychain service `audithelm` and its accounts, `AUDITHELM_*` env vars, and `.palsync/audithelm.json`.
- `skills/<name>/SKILL.md`: the workflow and SEO/AuditHelm skills, installed to the target's `.agents/skills/<name>/` with `.claude/skills/<name>` symlinks.
- `templates/`: installed to the target's `.agents/growth-templates/`. `templates/CHECKLIST.template.md` is generated from the private seo-playbook repo; do not edit it by hand. `templates/CLAUDE.growth.md` is the managed block for the **target** workspace's `CLAUDE.md`, not this repo's.
- `test/*.test.js`: `node --test` suites.
- `eval/`: development-only offline skill eval harness (spec 56; not shipped, never part of `npm test`). See `eval/README.md`.
- `scripts/verify.sh`: the repo check used by the Claude verify gate (not shipped).
- `MASTER_PLAN.md`: the build spec. `specs/MASTER_PLAN.md` is a relative symlink to it. Edit `MASTER_PLAN.md` only.
- `specs/NN-*.md` + `specs/manifest.json`: build specs and their status. Finished specs move to `specs/archive/`; a spec that a shipped file names stays in `specs/`.

## Checks

- Repo check: `scripts/verify.sh` (`bash -n bin/install.sh`, `test -x bin/install.sh`, `SKILL.md` frontmatter, `npm test`). Run `npm install` once first. It must pass before every commit.
- Each `SKILL.md` needs YAML frontmatter with `name` (equal to the directory name) and `description`; `scripts/verify.sh` checks this.
- Full: the verification script in `specs/26-v3-verification.md` (Signs of Success). It runs a 2-pass `mktemp -d` sandbox install and needs network access and `npx`.
- Optional: `eval/run.sh --agent claude|codex|pi`. It is opt-in and prints a cost estimate before any paid run.
- `shellcheck` is not installed on this machine.

## Spec Workflow

- `specs/manifest.json` sets `execution_order`, `retry_limit: 3`, and per-spec `status` (`passed` / `pending` / `blocked`) and `attempts`. Pending specs stay at the end of `execution_order`. Each spec file has a matching `status` in its YAML header and names the shared rules file it reads first (for example `specs/COMMON_V4.md`). Older runbooks: `specs/archive/CHAIN.md`, `specs/archive/CHAIN_V3.md`, `specs/EVIDENCE_V3.md`.
- After 3 failed test-fix attempts, set `"status": "blocked"` and stop with the exact error.
- Commit each spec as `feat(spec-NN): <summary>`; other changes use plain Conventional Commits.
- A working doc that no shipped file, `AGENTS.md`, `MASTER_PLAN.md`, `README.md`, or `specs/manifest.json` references stays local: add it to `.gitignore`. Check `git status` for such files before each commit.
- A new spec does not need an entry in this file. Record it in `specs/manifest.json` and `MASTER_PLAN.md`.

## Doc Sync

`README.md` lists every installed skill, template, env var (`PAL_GROWTH_PROVIDERS`, `PAL_GROWTH_DIR`, `PAL_GROWTH_WORKSPACE`), onboarding step, and sprint step. Update it when any of these change. Rule changes in `MASTER_PLAN.md` must also land in the affected `SKILL.md`/template files.

## Palsync Boundary

- pal-growth depends on the pinned palsync git ref and deep-requires only these shared modules, as read-only interfaces: `src/core/preview`, `src/core/lock`, `src/core/stableStringify`, `src/auth/credentialStore`, `src/platform/keychain`, `src/mcp/{context,envelope,toolSchema}`.
- palsync owns `palbuilder-frontend`, the `pal_*` MCP tools, `screenshot`, `preview`, `regression`, and `completionGate`.
- pal-growth owns `palbuilder-seo`, `audithelm-init`, `seo-fix`, `seo-geo`, `seo-verify`, `seo-autofix`, `seo-migrate`, their shared rules (`skills/palbuilder-seo/references/{seo-rules.md,seo-autofix-classes.md}`), and the `audithelm_*`, `pal_seo_*`, and `growth_*` MCP tools served by `pal-growth-mcp`.
- Target-repo overrides live only in the target's `CLAUDE.md` managed block (`<!-- pal-growth:start -->` ... `<!-- pal-growth:end -->`). palsync's `pruneSkills()` prunes only its own skill names and leaves content outside its `AGENTS.md` managed block alone. Companion state goes in the target's `.palsync/`; cross-session notes in `BACKLOG.md`.
- palsync loads `.claude/skills/<name>/SKILL.md` for Claude Code and `.agents/skills/<name>/SKILL.md` for other agents (`codex`, `pi`, `opencode`, `gemini`, `cursor`, `copilot`, `antigravity`). Default `PAL_GROWTH_PROVIDERS=claude,codex,pi`.

## Product Rules (summary)

The full rules are in `MASTER_PLAN.md` §1 and the named skills. Keep code, skills, and templates consistent with them.

- **Business profile:** every recommendation starts from `.palsync/growth-profile.json` and loads only the matching `PLAYBOOKS.md` section. See `skills/growth-init`.
- **Data sources:** measure only with AuditHelm data (Search Console, AI visibility, audit findings, keyword tools) and owner-supplied attribution answers, until the owner's first-party analytics source is configured. Never invent keyword difficulty or search volume; a `null` volume means "no data", not 0. Paid AuditHelm calls (for example `audithelm_backlinks` with `refresh: true`) need a cost estimate first.
- **Measurement:** every proposal has a forecast and a success metric. `growth-measure` judges results through the noise band (`growth_measure_band`) and writes `- **Forecast Accurate:**`. See `MASTER_PLAN.md` §3.12.
- **Learning loop:** `growth-propose` uses `## Tested Learnings` and `growth_calibration`, and stops when `growth_profile_stamp` returns `match: false`. See `MASTER_PLAN.md` §3.3.
- **No local rendering:** PalBuilder workflows and JEXL evaluate on the server. Visual and speed checks run as `edit -> pal_push` (test instance, not production) `-> preview / screenshot (1440px, 768px, 390px) / pal_seo_audit (Lighthouse)`.
- **Approval lifecycle (HITL):** `DRAFT` -> `APPROVED` -> `SHIPPED_TEST` -> `PUBLISHED` -> `MEASURED`. `off-site` and `tracker-task` use `DRAFT` -> `APPROVED` -> `OWNER_DONE` -> `MEASURED`. `DRAFT` or `APPROVED` -> `REJECTED` is terminal. The skills run in four lanes:
  1. `seo-direction` writes `STRATEGY.md` (§3.2).
  2. `growth-propose` writes `DRAFT` proposals and stays read-only on site code (§3.3).
  3. `growth-execute` runs only `APPROVED` on-site proposals, backs up first, and is the only runner of `seo-fix`/`seo-autofix` and the only caller of `audithelm_update_finding` (§3.4); that MCP tool requires `proposalId` and refuses calls without it, while the CLI `--proposal` flag stays optional for the owner.
  4. `growth-measure` measures shipped proposals and writes revert proposals on a `loss` (§3.12).
- **Installed third-party skills:** `bin/install.sh` installs `impeccable` and 10 `coreyhaines31/marketingskills` skills, with pruning rules in `MASTER_PLAN.md` §3.1.
- **Context files in the target workspace:** the list of files and what each may hold is in `MASTER_PLAN.md` §1. Do not store passwords or keys in any of them.

## Authoring

Use progressive disclosure (`SKILL.md` YAML frontmatter `name` + concise `description`), prefer deterministic CLI/MCP checks over guesses, and never leak secrets (`request_secret` with `delivery: "file"`, or keychain/hidden prompts).
