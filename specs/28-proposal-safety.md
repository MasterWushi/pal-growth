# Spec 28: Proposal Safety Gates

```yaml
id: "28-proposal-safety"
status: "passed"
depends_on:
  - "26-v3-verification"
estimated_steps: 8
target_files:
  - "skills/growth-propose/SKILL.md"
  - "skills/growth-execute/SKILL.md"
  - "skills/growth-measure/SKILL.md"
  - "templates/PROPOSAL.template.md"
  - "templates/CLAUDE.growth.md"
  - "AGENTS.md"
  - "MASTER_PLAN.md"
  - "specs/MASTER_PLAN.md"
  - "README.md"
  - "specs/26-v3-verification.md"
  - "specs/manifest.json"
```

## Goal

Close the proposal lifecycle safety gaps: an owner REJECTED status, a `Depends on:` gate, a pre-change backup, a Lighthouse baseline with a regression gate, a 3-attempt retry cap with restore, a read-only production check, and a revert proposal on `loss`.

## Hard Constraints

1. Follow `specs/CHAIN.md` Run protocol and Guardrails. No paid calls. Never run `bin/install.sh` in the repo root.
2. Do not touch spec 27 or the analytics rules.
3. `MASTER_PLAN.md` and `specs/MASTER_PLAN.md` stay identical (`cmp`). Edit `AGENTS.md`; never replace the `CLAUDE.md` symlink.
4. Keep each `SKILL.md` under 200 lines with intact YAML frontmatter.
5. No new shipped files.

## Required changes

1. **REJECTED status.** Owner may set `- **Status:** REJECTED` on a `DRAFT` or `APPROVED` proposal and fill `- **Rejected Reason:**`. Lifecycle: `DRAFT` -> `APPROVED` -> `SHIPPED_TEST` -> `PUBLISHED` -> `MEASURED`; `off-site` `DRAFT` -> `APPROVED` -> `OWNER_DONE` -> `MEASURED`; `DRAFT` or `APPROVED` -> `REJECTED` (terminal). `growth-propose` keeps `REJECTED` out of the open-overlap list but checks rejected proposals for the same target and defect; it re-proposes only with new evidence and `- **Supersedes:** <id>`. `growth-execute` Step 0 hard-stops on `REJECTED`. `growth-measure` ignores `REJECTED`.
2. **`Depends on:` gate.** `growth-execute` Step 0 requires every dependency to be `SHIPPED_TEST`, `PUBLISHED`, `MEASURED`, or `OWNER_DONE`. A `REJECTED` dependency stops the run with a remove-or-re-propose message; any other status stops the run and names the blocking proposal and its status. No file edits on stop.
3. **Pre-change backup.** Before the `new-page` pre-pass and Pass A, copy every existing `Scoped Files` entry to `.palsync/growth-runs/NNN-before/<same relative path>`. Record the git HEAD sha (or `no git`) and the new files. The receipt gets a `Backup:` line.
4. **Lighthouse baseline + regression gate.** Before Pass A, run `palsync lighthouse` on the test instance for the target URL(s) and save scores to `.palsync/growth-runs/NNN-lighthouse-before.json`. For `new-page`, use one existing page on the same template/blueprint family as the baseline and name it. Gate 5 fails when any category score drops more than 5 points below baseline (5 = owner-adjustable assumption; state it). The receipt records before/after scores.
5. **Retry cap = 3.** Each Step 2 gate allows at most 3 fix-and-recheck attempts. On the 3rd failure: restore `Scoped Files` from `NNN-before/`, delete new files, undo `new-page` wiring, re-push with `pal_push` (if the restore push fails, report the test instance as dirty with the exact error), keep `- **Status:** APPROVED`, write `## Verification Receipt` with `Result: FAILED at gate <N>` and the exact error, and stop.
6. **Production check.** `growth-measure` checks the live production URL(s) read-only (web fetch or `curl -sL`; never `pal_push`/sync) when it records a publish date and for `PUBLISHED` proposals with no check yet. It compares title, meta description, canonical, and `H1` with `.palsync/growth-runs/NNN-protected.json` and records `Production Check: match | mismatch (<fields>) | not checked (<exact error>)` in `## Measurement`. A mismatch keeps `SHIPPED_TEST`, does not write `Published:`, names the differing fields, and does not start the measurement clock.
7. **Revert path on `loss`.** `growth-measure` also writes a DRAFT `proposals/NNN-revert-<slug>.md` (next number) with `- **Reverts:** <id>`, the same `Type` and `Scoped Files`, and `## Proposed Change` = restore files from `.palsync/growth-runs/<id>-before/`. It first runs `git log --since=<SHIPPED_TEST Executed At> -- <each Scoped File>` and lists later commits; if any exist, it adds `Owner decision needed:` because a blind restore would overwrite later work. The `growth-measure` write lane expands to new revert proposal files in `proposals/`. `growth-execute` restores the backup for a `- **Reverts:** <id>` proposal in place of Pass A/B/C content work and still runs every Step 2 gate.
8. **Template fields.** Add `Rejected Reason`, `Supersedes`, `Reverts` to the header; `Backup`, `Lighthouse Baseline`, `Result` to `## Verification Receipt`; `Production Check` to `## Measurement`. Keep the template status comment in sync.
9. **README.** Update prose and Mermaid diagrams (status lifecycle, `growth-execute` Flow, `growth-measure` Flow, overview) for REJECTED, the dependency stop, backup and Lighthouse baseline, the 3-attempt cap and restore, the production check, and the revert proposal. Validate with `npx -y @mermaid-js/mermaid-cli`.
10. **Spec 26.** Add `REJECTED` to the template status loop and the `growth-execute` status check.

## Steps

1. Run the Run protocol steps 1–2. Read the target files and `specs/23-growth-measure-skill.md`.
2. Write the spec, then apply the changes to the skills, templates, rules, README, and spec 26.
3. Copy `MASTER_PLAN.md` to `specs/MASTER_PLAN.md`. Add the manifest entry and `execution_order` item.
4. Run Signs of Success and the spec 26 sections 1–5 check. Do the Handoff.

## Signs of Success

```bash
set -euo pipefail
test -s specs/28-proposal-safety.md
bash -n bin/install.sh && test -x bin/install.sh
cmp -s MASTER_PLAN.md specs/MASTER_PLAN.md || { echo "MASTER_PLAN copies differ"; exit 1; }
test -L CLAUDE.md || { echo "CLAUDE.md symlink broken"; exit 1; }
for s in seo-direction growth-propose growth-execute growth-init growth-measure; do
  python3 - "skills/$s/SKILL.md" "$s" <<'PY'
import re, sys
p, n = sys.argv[1], sys.argv[2]
t = open(p, encoding="utf-8").read()
m = re.match(r"^---\n(.*?)\n---\n", t, re.S)
assert m and re.search(rf"^name:\s*{re.escape(n)}\s*$", m.group(1), re.M), p
assert re.search(r"^description:\s*\S+", m.group(1), re.M), p
assert len(t.splitlines()) <= 200, p + " too long"
PY
done
for f in templates/PROPOSAL.template.md skills/growth-propose/SKILL.md skills/growth-execute/SKILL.md skills/growth-measure/SKILL.md templates/CLAUDE.growth.md AGENTS.md MASTER_PLAN.md README.md; do
  grep -qF 'REJECTED' "$f" || { echo "$f missing REJECTED"; exit 1; }
done
for s in 'Rejected Reason' 'Supersedes' 'Reverts' 'Backup' 'Lighthouse Baseline' 'Result' 'Production Check'; do
  grep -qF "$s" templates/PROPOSAL.template.md || { echo "template missing $s"; exit 1; }
done
for s in 'Depends on' 'NNN-before' 'NNN-lighthouse-before.json' '5 points' 'Result: FAILED at gate' 'pal_push'; do
  grep -qF "$s" skills/growth-execute/SKILL.md || { echo "growth-execute missing $s"; exit 1; }
done
for s in 'Production Check' 'Reverts:' 'git log --since' 'curl -sL' 'NNN-protected.json'; do
  grep -qF "$s" skills/growth-measure/SKILL.md || { echo "growth-measure missing $s"; exit 1; }
done
grep -qF 'Supersedes' skills/growth-propose/SKILL.md
grep -qF 'REJECTED' templates/CLAUDE.growth.md
grep -qF 'REJECTED' specs/26-v3-verification.md
grep -qF 'REJECTED' README.md
python3 - <<'PY'
import json
m = json.load(open("specs/manifest.json"))
ids = [s["id"] for s in m["specs"]]
assert "28-proposal-safety" in ids, "spec 28 missing"
assert m["execution_order"][-1] == "28-proposal-safety", "execution_order"
by_id = {s["id"]: s["status"] for s in m["specs"]}
assert by_id["27-first-party-analytics"] == "pending", "27 must stay pending"
assert by_id["28-proposal-safety"] == "passed", "28 not passed"
PY
command -v rg >/dev/null && { rg -q 'REJECTED' README.md; }
echo "SPEC 28 PASSED"
```

## Handoff

None. This spec follows the v3 chain. Spec 27 stays pending for `specs/ANALYTICS_CONTRACT.md`.
