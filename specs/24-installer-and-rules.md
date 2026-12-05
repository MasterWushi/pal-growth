# Spec 24: Installer, Deliverables, and Repo Rules

```yaml
id: "24-installer-and-rules"
status: "pending"
depends_on:
  - "23-growth-measure-skill"
estimated_steps: 7
target_files:
  - "bin/install.sh"
  - "AGENTS.md"
  - "MASTER_PLAN.md"
  - "specs/MASTER_PLAN.md"
```

## Goal

Ship the v3 file set (12 files: 5 skills, 5 templates, installer, README) and make the repo rules match v3.

## Hard Constraints

1. Follow `specs/CHAIN.md` Run protocol and Guardrails. Never run `bin/install.sh` in the repo root.
2. Installer stays portable: `set -euo pipefail`, `perl -0777`, no GNU-only flags. Keep it idempotent.
3. `MASTER_PLAN.md` and `specs/MASTER_PLAN.md` stay identical (`cmp`).
4. Edit `AGENTS.md` (the `CLAUDE.md` symlink target). Never replace the symlink.

## Required changes

1. **`bin/install.sh`:** add `growth-measure` to the skill list (same copy + `.claude/skills/` symlink logic). `templates/` is already copied as a whole folder, so `PLAYBOOKS.md` needs no change; confirm it.
2. **`AGENTS.md`:**
   - "exactly 10 files" → "exactly 12 files"; list `skills/{seo-direction,growth-propose,growth-execute,growth-init,growth-measure}/SKILL.md` and `templates/{CLAUDE.growth.md,STRATEGY.template.md,PROPOSAL.template.md,BLUEPRINTS.md,PLAYBOOKS.md}`; "4 custom skills" → "5 custom skills".
   - Replace the analytics bullet with the **Analytics rule** (canonical text). In the AuditHelm bullet, replace "full query list" with "at most 25 top queries, 25 top pages, and 100 query/page pairs per period; not a full list".
   - Add the **Business profile rule** and the **Measurement rule** under Hard Constraints.
   - 2-stage workflow → add stage 4 `growth-measure` and the Lifecycle v3 statuses.
   - Context boundaries: add `.palsync/growth-profile.json` (business profile), `.palsync/growth-data/` (raw tool output), `.palsync/growth-runs/` (no-clobber snapshots), `PLAYBOOKS.md` (evidence per business type).
   - Spec workflow: mention `specs/CHAIN_V3.md` and `specs/EVIDENCE_V3.md`.
3. **`MASTER_PLAN.md` (both copies):** same rule changes and the 12-file deliverable list. Add a short "v3 realignment" section that points to `specs/EVIDENCE_V3.md`.

## Steps

1. Run the Run protocol steps 1–2. Read the target files.
2. Make the changes. Copy `MASTER_PLAN.md` to `specs/MASTER_PLAN.md`.
3. Run Signs of Success. Commit `feat(spec-24): ship growth-measure and v3 repo rules`. Do the Handoff.

## Signs of Success

```bash
set -euo pipefail
bash -n bin/install.sh && test -x bin/install.sh
grep -qF 'growth-measure' bin/install.sh || { echo "installer lacks growth-measure"; exit 1; }
cmp -s MASTER_PLAN.md specs/MASTER_PLAN.md || { echo "MASTER_PLAN copies differ"; exit 1; }
test -L CLAUDE.md || { echo "CLAUDE.md symlink broken"; exit 1; }
for f in AGENTS.md MASTER_PLAN.md; do
  for s in 'exactly 12 files' growth-measure PLAYBOOKS.md growth-profile.json 'MEASURED' 'first-party analytics'; do
    grep -qF "$s" "$f" || { echo "$f missing: $s"; exit 1; }
  done
done
! grep -qF 'exactly 10 files' AGENTS.md MASTER_PLAN.md || { echo "old count"; exit 1; }
! grep -qF 'full query list' AGENTS.md MASTER_PLAN.md || { echo "old GSC wording"; exit 1; }
grep -qF 'EVIDENCE_V3.md' AGENTS.md
echo "SPEC 24 PASSED"
```

## Handoff

Follow `specs/CHAIN.md` Handoff. Next: `25-readme-v3`, file `specs/25-readme-v3.md`.
