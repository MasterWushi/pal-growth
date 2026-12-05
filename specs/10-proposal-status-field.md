# Spec 10: Fix the Proposal Status Field

```yaml
id: "10-proposal-status-field"
status: "passed"
depends_on:
  - "09-atomic-proposals"
estimated_steps: 6
target_files:
  - "templates/PROPOSAL.template.md"
  - "skills/growth-propose/SKILL.md"
  - "skills/growth-execute/SKILL.md"
  - "templates/CLAUDE.growth.md"
  - "README.md"
  - "MASTER_PLAN.md"
  - "specs/MASTER_PLAN.md"
  - "AGENTS.md"
```

## Goal

`templates/PROPOSAL.template.md:3` is ``- **Status:** `Status: DRAFT` ``. Every MLC proposal rendered `- **Status:** Status: DRAFT`. Make the field hold only the value, and make `growth-execute` read it safely, including old proposals.

---

## Hard Constraints

1. New format, exact: `- **Status:** DRAFT` (values: `DRAFT`, `APPROVED`, `SHIPPED_TEST`). The lifecycle note moves to a separate line or comment.
2. `growth-execute` must read the value after `**Status:**`, strip a leading `Status:` if present (legacy files), and accept only `APPROVED`. Everything else is a hard stop, as today. Describe the legacy form in words ("a value that starts with a second `Status:` label"). Do not write the doubled label as a literal string.
3. `growth-execute` writes `SHIPPED_TEST` in the new format.
4. Prose like "flip to `Status: APPROVED`" may stay as prose, but must say what to type in the field: `APPROVED`.

---

## Steps

1. Follow `specs/CHAIN.md` Run protocol steps 1–2.
2. `rg -n 'Status: (DRAFT|APPROVED|SHIPPED_TEST)' skills templates README.md MASTER_PLAN.md AGENTS.md` and list every hit.
3. Fix the template header line (constraint 1).
4. Update `skills/growth-execute/SKILL.md` approval gate and the ship step (constraints 2–3).
5. Update the other hits so each one is correct for the new format (constraint 4).
6. Update `MASTER_PLAN.md`, `cp MASTER_PLAN.md specs/MASTER_PLAN.md`, run Signs of Success, commit, and hand off.

---

## Signs of Success

```bash
set -euo pipefail
t=templates/PROPOSAL.template.md; e=skills/growth-execute/SKILL.md
grep -qE '^- \*\*Status:\*\* `?DRAFT`?' "$t" || { echo "template status line not fixed"; exit 1; }
! grep -qE '^- \*\*Status:\*\* `?Status:' "$t" || { echo "duplicated Status remains"; exit 1; }
grep -qiF 'legacy' "$e" || { echo "growth-execute lacks legacy Status: handling"; exit 1; }
grep -qF '**Status:**' "$e" || { echo "growth-execute does not name the field"; exit 1; }
grep -qF 'SHIPPED_TEST' "$e" || { echo "ship value missing"; exit 1; }
# Simulate the parse rule on new and legacy headers
for line in '- **Status:** APPROVED' '- **Status:** Status: APPROVED' '- **Status:** `APPROVED`' '- **Status:** `Status: APPROVED` *(Lifecycle: `DRAFT` -> `APPROVED` -> `SHIPPED_TEST`)*'; do
  v="$(printf '%s\n' "$line" | sed -E 's/^- \*\*Status:\*\* *//; s/`//g; s/^Status: *//; s/ *\*\(.*\)\* *$//; s/ +$//')"
  test "$v" = "APPROVED" || { echo "parse rule fails on: $line"; exit 1; }
done
cmp -s MASTER_PLAN.md specs/MASTER_PLAN.md || { echo "MASTER_PLAN copies differ"; exit 1; }
echo "SPEC 10 PASSED"
```

The simulated parse in the script must match the rule written in `growth-execute`. If you write a different rule, change the script to match it.

## Handoff

Follow `specs/CHAIN.md` Handoff. Next: `11-propose-run-hygiene`, file `specs/11-propose-run-hygiene.md`.
