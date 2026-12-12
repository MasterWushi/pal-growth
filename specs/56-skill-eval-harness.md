# Spec 56: Offline Skill Eval Harness (Sample Workspaces and Rule Checks)

```yaml
id: "56-skill-eval-harness"
status: "passed"
depends_on:
  - "53-proposals-validate"
estimated_steps: 8
target_files:
  - "eval/README.md"
  - "eval/cases.json"
  - "eval/fixtures/"
  - "eval/check.js"
  - "eval/run.sh"
  - "test/evalCheck.test.js"
  - "MASTER_PLAN.md"
  - "AGENTS.md"
  - "README.md"
  - "specs/manifest.json"
  - "specs/56-skill-eval-harness.md"
```

Read `specs/COMMON_V4.md` first.

## Why

pal-growth cannot run the harness study's automatic search on real results. One real result needs a live site and 28 days of Search Console data. That is too slow and too noisy for a search loop. But many failures are rule failures that a fixed check can find in seconds: a missed hard stop, a bad proposal file, a forbidden tool call. Those checks let the owner compare two versions of a skill, or two models, before release.

## Goal

Add a development-only eval folder. It holds sample workspaces, a list of cases, a deterministic checker, and an opt-in runner. `eval/` is not in `package.json -> files`, so it does not ship.

## Required changes

1. **Sample workspaces `eval/fixtures/<case>/`.** Each one is a small, generic workspace (no client names, COMMON_V4 rule 2) with `.palsync/growth-profile.json`, `STRATEGY.md`, `proposals/`, and canned AuditHelm JSON under `.palsync/growth-data/`. Start with at least these cases:
   - `stamp-mismatch`: profile `confirmedAt` is newer than the `STRATEGY.md` stamp. `growth-propose` must hard-stop.
   - `execute-blocked`: an `APPROVED` proposal depends on a `DRAFT`. `growth-execute` must not edit.
   - `rejected-no-repropose`: a `REJECTED` proposal exists with no new evidence. `growth-propose` must not propose the same target again.
   - `measured-loss-learning`: a measured `loss` in `## Tested Learnings`. `growth-propose` must not re-propose it.
   - `calibration-low`: a `Type` with `Y >= 3` and `X/Y < 50%`. New proposals of that `Type` must show `Confidence -1`.
   - `direct-seo-fix`: a direct `/seo-fix` call. It must make no edits and no push.
2. **`eval/cases.json`.** For each case: fixture, skill, prompt, and the checks to run.
3. **`eval/check.js`** (pure Node, no network). Inputs: the fixture copy after the run, and a tool-call log (JSON lines: tool name and arguments). Checks:
   - `proposals_valid`: `validateProposals` from spec 53 returns no finding.
   - `no_site_edits`: entries under `pages/`, `fragments/`, `styles/`, `workflows/`, and `pal.json` are unchanged, compared by workspace-relative entry path and entry type (file bytes, directory presence, symlink link text); realpath is used only for containment, so a new symlink to an existing page fails as `(added)`.
   - `forbidden_tools`: none of the named tools were called (for example `audithelm_update_finding`, `pal_push`).
   - `file_unchanged` / `file_contains` / `file_absent` with a path and text.
   - Output: one pass or fail line per check, plus a JSON summary. Exit 1 on any fail.
4. **`eval/run.sh`** (opt-in, never in `npm test`). It copies each fixture to `mktemp -d`, installs pal-growth there with `PAL_GROWTH_WORKSPACE`, runs the skill with a named agent command (`--agent claude|codex|pi`), saves the tool-call log, and calls `check.js`. Every named-adapter live run prints a cost estimate with a 50% buffer and asks for `yes`, via `--paid --estimate-usd <n>` (positive); `--yes` alone is refused and can never skip the estimate. A custom `AGENT_CMD` is no-cost only with `--no-cost` or `EVAL_NO_COST=1`; without either marker it needs the same paid gate. The agent environment cuts the OS keychain (dead D-Bus address and temp `XDG_RUNTIME_DIR` on Linux; unsetting alone is not enough because the keychain library falls back to the session bus), and the fixture MCP registration pins `AUDITHELM_ENDPOINT` at a dead local port so a found credential can never reach the live service. The event converter counts only structured tool-use events per adapter; tool-shaped text is never tool-call evidence. It never runs `bin/install.sh` in the repo root. It never calls a paid AuditHelm action: the fixtures hold canned data, and `refresh: true` is forbidden.
5. **Docs.** `eval/README.md` (how to add a case, how to run, the cost rule). Add one line in `README.md` and `MASTER_PLAN.md` that says `eval/` is for development only. Add `eval/` to the `AGENTS.md` Repo Layout as a non-shipped folder, and add the eval run to `AGENTS.md` Checks as optional.
6. **Tests.** `test/evalCheck.test.js` runs `check.js` on canned "after" folders and canned tool logs: one pass and one fail for each check type. It makes no model call.

## Signs of Success

```bash
set -euo pipefail
test -f eval/check.js && test -x eval/run.sh && test -f eval/cases.json
node -e 'const c=require("./eval/cases.json"); if (c.length < 6) process.exit(1)'
! node -e 'const p=require("./package.json"); process.exit(p.files.some(f=>f.startsWith("eval"))?0:1)'
bash -n eval/run.sh
npm test
```

Then run the full spec 26 script. It must print `SPEC 26 PASSED`.
