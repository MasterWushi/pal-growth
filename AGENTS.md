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

**Sources of truth:** [`PURPOSE.md`](PURPOSE.md) holds the product rules (mission, non-goals, hard constraints, workspace context files). The skills under `skills/` hold the workflow details; `templates/CLAUDE.growth.md` is the managed block installed into target workspaces. `specs/manifest.json` lists what each spec added. When this file and `PURPOSE.md` disagree on a product rule, `PURPOSE.md` wins; fix this file.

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

Shipped (`package.json -> files`): `bin/`, `src/`, `skills/`, `templates/`, `README.md`. Do not add shipped files without updating `README.md` and, when the new file changes a product rule, `PURPOSE.md`.

- `bin/install.sh` (`0755`): idempotent installer, run from a *target* workspace root. Keep it portable (Linux + macOS, `set -euo pipefail`, `perl -0777` instead of GNU-only `sed -i`). It registers `pal-growth-mcp` by merging into `.mcp.json` (Claude), `.codex/config.toml` (Codex), and `.pi/mcp.json` (Pi) per `PAL_GROWTH_PROVIDERS`. It must keep every other server entry, palsync's included.
- `bin/pal-growth.js`, `bin/pal-growth-mcp.js`: CLI and MCP entry points.
- `src/core/`, `src/mcp/`, `src/cli/`: the runtime. Keep its interfaces stable: tool names, keychain service `audithelm` and its accounts, `AUDITHELM_*` env vars, and `.palsync/audithelm.json`.
- `skills/<name>/SKILL.md`: the workflow and SEO/AuditHelm skills, installed to the target's `.agents/skills/<name>/` with `.claude/skills/<name>` symlinks.
- `templates/`: installed to the target's `.agents/growth-templates/`. `templates/CHECKLIST.template.md` is generated from the private seo-playbook repo; do not edit it by hand. `templates/CLAUDE.growth.md` is the managed block for the **target** workspace's `CLAUDE.md`, not this repo's.
- `test/*.test.js`: `node --test` suites.
- `eval/`: development-only offline skill eval harness (spec 56; not shipped, never part of `npm test`). See `eval/README.md`.
- `scripts/verify.sh`: the repo check used by the Claude verify gate (not shipped).
- `PURPOSE.md`: product mission, non-goals, hard constraints, and workspace context files (not shipped). Edit `PURPOSE.md` for product rules; edit the owning skill/template for workflow detail.
- `specs/NN-*.md` + `specs/manifest.json`: build specs and their status. Finished specs move to `specs/archive/`; a spec that a shipped file names stays in `specs/`.

## Checks

- Repo check: `scripts/verify.sh` (`bash -n bin/install.sh`, `test -x bin/install.sh`, `SKILL.md` frontmatter, `npm test`). Run `npm install` once first. It must pass before every commit.
- Each `SKILL.md` needs YAML frontmatter with `name` (equal to the directory name) and `description`; `scripts/verify.sh` checks this.
- Full: the verification script in `specs/26-v3-verification.md` (Signs of Success). It runs a 2-pass `mktemp -d` sandbox install and needs network access and `npx`.
- Optional: `eval/run.sh --agent claude|codex|pi`. It is opt-in and prints a cost estimate before any paid run.
- `shellcheck` is not installed on this machine.

## Spec Workflow

- `specs/manifest.json` sets `execution_order`, `retry_limit: 3`, and per-spec `status` (`passed` / `pending` / `blocked` / `parked`) and `attempts`. Pending specs stay at the end of `execution_order`. A `parked` spec waits on outside input, is not in `execution_order`, and its file stays in `specs/` (for example spec 27 waits for `specs/ANALYTICS_CONTRACT.md`); record a `parked_reason` in the manifest and the spec YAML header. Each spec file has a matching `status` in its YAML header and names the shared rules file it reads first (for example `specs/COMMON_V4.md`). Older runbooks: `specs/archive/CHAIN.md`, `specs/archive/CHAIN_V3.md`, `specs/EVIDENCE_V3.md`.
- After 3 failed test-fix attempts, set `"status": "blocked"` and stop with the exact error.
- Commit each spec as `feat(spec-NN): <summary>`; other changes use plain Conventional Commits.
- A working doc that no shipped file, `AGENTS.md`, `PURPOSE.md`, `README.md`, or `specs/manifest.json` references stays local: add it to `.gitignore`. Check `git status` for such files before each commit.
- A new spec does not need an entry in this file. Record it in `specs/manifest.json`; update `PURPOSE.md` only when the spec changes a product rule.

## Doc Sync

`README.md` lists every installed skill, template, env var (see the README env-var list), onboarding step, and sprint step. Update it when any of these change. Rule changes in `PURPOSE.md` must also land in the affected `SKILL.md`/template files; `test/docSync.test.js` checks that the README still names every skill, template, and `PAL_GROWTH_*` env var the installer reads.

## Palsync Boundary

- pal-growth depends on the pinned palsync git ref and deep-requires only these shared modules, as read-only interfaces: `src/core/preview`, `src/core/lock`, `src/core/stableStringify`, `src/auth/credentialStore`, `src/platform/keychain`, `src/mcp/{context,envelope,toolSchema}`.
- palsync owns `palbuilder-frontend`, the `pal_*` MCP tools, `screenshot`, `preview`, `regression`, and `completionGate`.
- pal-growth owns `palbuilder-seo`, `audithelm-init`, `seo-fix`, `seo-geo`, `seo-verify`, `seo-autofix`, `seo-migrate`, their shared rules (`skills/palbuilder-seo/references/{seo-rules.md,seo-autofix-classes.md}`), and the `audithelm_*`, `pal_seo_*`, and `growth_*` MCP tools served by `pal-growth-mcp`.
- Target-repo overrides live only in the target's `CLAUDE.md` managed block (`<!-- pal-growth:start -->` ... `<!-- pal-growth:end -->`). palsync's `pruneSkills()` prunes only its own skill names and leaves content outside its `AGENTS.md` managed block alone. Companion state goes in the target's `.palsync/`; cross-session notes in `BACKLOG.md`.
- palsync loads `.claude/skills/<name>/SKILL.md` for Claude Code and `.agents/skills/<name>/SKILL.md` for other agents (`codex`, `pi`, `opencode`, `gemini`, `cursor`, `copilot`, `antigravity`). Default `PAL_GROWTH_PROVIDERS=claude,codex,pi`.

## Product Rules (summary)

Product rules live in `PURPOSE.md` (hard constraints, lifecycle, measurement, data sources) and `templates/CLAUDE.growth.md` (the managed block installed into target workspaces); workflow detail lives in the named skills. Business profile: every recommendation starts from `.palsync/growth-profile.json` and loads `templates/PLAYBOOKS.md` → `## All Business Types` plus only the matching `## <playbook>` section. Keep code, skills, and templates consistent with `PURPOSE.md`.

## Authoring

Use progressive disclosure (`SKILL.md` YAML frontmatter `name` + concise `description`), prefer deterministic CLI/MCP checks over guesses, and never leak secrets (`request_secret` with `delivery: "file"`, or keychain/hidden prompts).
