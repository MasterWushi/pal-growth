# Spec 22: `growth-execute` Realign

```yaml
id: "22-execute-realign"
status: "pending"
depends_on:
  - "21-propose-realign"
estimated_steps: 6
target_files:
  - "skills/growth-execute/SKILL.md"
```

## Goal

`growth-execute` handles the v3 types and statuses, runs Pass C only when the proposal asks for it, protects earlier passes with a saved snapshot, records a baseline for measurement, and stops writing unmeasured "learnings". Fixes `specs/EVIDENCE_V3.md` A.5 and A.6.

## Hard Constraints

1. Follow `specs/CHAIN.md` Run protocol and Guardrails.
2. Keep the approval gate parse rule, the test-instance-only rule, and the gate order.
3. Skill stays under 200 lines.

## Required changes

1. **Step 0 gate:** still continue only on `APPROVED`. Add: if `Type: off-site`, stop and say that the owner does this work and sets `OWNER_DONE`. Statuses `PUBLISHED` and `MEASURED` stop like `SHIPPED_TEST`.
2. **Profile:** read `.palsync/growth-profile.json` and the matching playbook section for context. Do not ask questions here; if missing, stop and name `growth-init`.
3. **Blueprints:** the new-page pre-pass accepts `alternatives`, `integration`, `use-case`, and `pricing` (same dossier gate for `alternatives` as for `comparison`).
4. **`cro-update`:** run Pass B, then Pass C only if the proposal has Pass C scope.
5. **Pass C scoped:** if the proposal says `Pass C: none (<reason>)`, skip Pass C and write `Pass C: skipped (<reason>)` in the receipt. The `npx impeccable detect` gate still runs when CSS or markup changed.
6. **No-clobber snapshot:** after Pass A and after Pass B, write the protected values (title, meta description, canonical, H1, heading outline, JSON-LD types, approved headline/subhead/CTA text) to `.palsync/growth-runs/NNN-protected.json`. After Pass C, compare the rendered page to the file. A difference is a FAIL; return to Pass C.
7. **Baseline at ship:** in the receipt, record `Baseline Snapshot`: date, the target URL's GSC rows from the current AuditHelm period (or `no data: not in the top 25 pages / 100 pairs`), and the AuditHelm GSC period dates.
8. **Writeback:** replace the `## Tested Learnings` writeback with: append to `STRATEGY.md -> Decision Log` "shipped to test, not measured". Remind the owner: after the production publish, run `growth-measure` (it asks for the publish date).

## Steps

1. Run the Run protocol steps 1–2. Read the skill, `templates/PROPOSAL.template.md`, and `specs/CHAIN_V3.md`.
2. Make the changes.
3. Run Signs of Success. Commit `feat(spec-22): scope design pass, snapshot protected values, record baseline`. Do the Handoff.

## Signs of Success

```bash
set -euo pipefail
f=skills/growth-execute/SKILL.md
[ "$(wc -l < "$f")" -le 200 ] || { echo "skill too long"; exit 1; }
for s in off-site OWNER_DONE PUBLISHED MEASURED cro-update alternatives integration use-case pricing 'Pass C: skipped' '.palsync/growth-runs/' 'Baseline Snapshot' 'growth-measure' 'not measured' 'growth-profile.json'; do
  grep -qF "$s" "$f" || { echo "missing: $s"; exit 1; }
done
! grep -qE 'append a concise entry to .*Tested Learnings' "$f" || { echo "still writes unmeasured learnings"; exit 1; }
grep -qF 'APPROVED' "$f" && grep -qF 'pal_push' "$f"
echo "SPEC 22 PASSED"
```

## Handoff

Follow `specs/CHAIN.md` Handoff. Next: `23-growth-measure-skill`, file `specs/23-growth-measure-skill.md`.
