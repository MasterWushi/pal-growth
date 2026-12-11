# Spec 57: Skill Rule Audit (Protect the Owner in Code, Remove Rules That Do Not Help)

```yaml
id: "57-skill-rule-audit"
status: "pending"
depends_on:
  - "54-growth-state-tools"
  - "55-measure-noise-band"
  - "56-skill-eval-harness"
estimated_steps: 6
target_files:
  - "specs/RULE_AUDIT.md"
  - "skills/*/SKILL.md"
  - "templates/PROPOSAL.template.md"
  - "templates/STRATEGY.template.md"
  - "eval/cases.json"
  - "eval/fixtures/"
  - "test/seoSkills.test.js"
  - "MASTER_PLAN.md"
  - "README.md"
  - "specs/manifest.json"
  - "specs/57-skill-rule-audit.md"
```

Read `specs/COMMON_V4.md` first.

## Why

"The Mismanaged Geniuses Hypothesis" (Zhang, Li, Khattab, 2026) says that brittle hand-written steps can hold a capable model back. The harness study found that prompt playbooks tuned for one model can make another model worse. pal-growth has about 1,260 lines of rules in 14 `SKILL.md` files. Some rules protect the owner. Others tell the model how to think. The two kinds need different treatment.

## Goal

Classify every rule. Keep owner-protection rules and back them with code or an eval case. Remove "how to think" rules only when the eval shows no loss.

## Required changes

1. **Audit table `specs/RULE_AUDIT.md`.** One row per rule in each `SKILL.md` (and the reference sections of `PROPOSAL.template.md` and `STRATEGY.template.md`) with these columns: file and line, short rule text, class, enforcement, and decision.
   - **Class `protect`:** The rule stops harm to the owner or their site. Examples: owner approval, test-instance-only push, backup and restore, no analytics tags, no paid refresh without a cost estimate, the external-write ban, no secrets.
   - **Class `format`:** The rule makes the output readable by a tool or the owner (labels, statuses, file names).
   - **Class `method`:** The rule tells the model how to reason (scoring steps, research order, wording advice).
   - **Enforcement** is `code` (a spec 53-55 tool), `eval` (a spec 56 case), or `prompt only`.
2. **`protect` and `format` rules** stay. Each `protect` rule that is `prompt only` gets a new eval case in `eval/cases.json` (enforcement becomes `eval`). When no fixed check can cover it, set enforcement to `no check: <reason>`. No `protect` row stays `prompt only`.
3. **`method` rules.** For each one that the audit marks as a removal candidate, run the spec 56 eval with and without the rule, on at least two agents (for example `claude` and `codex`). Remove the rule only when no case gets worse on any agent. Record the runs and the result in `RULE_AUDIT.md`. Each paid eval batch needs a cost estimate with a 50% buffer and owner approval first.
4. **Test rule conflict.** `AGENTS.md` says never delete a test or weaken an assertion. Some needles in `test/seoSkills.test.js` check rule prose. Remove such a needle only when one of these is true, and record which one in `RULE_AUDIT.md`:
   - A code test of equal or greater strength replaced it (spec 53-55 tests or `test/evalCheck.test.js`).
   - The owner approved the removal by name.
   Otherwise keep the rule text and the needle.
5. **Docs.** Update `MASTER_PLAN.md` and `README.md` only where a removal changes documented behavior. Apply COMMON_V4 rule 7 for the managed block size.

## Signs of Success

```bash
set -euo pipefail
test -f specs/RULE_AUDIT.md
grep -q "| protect |" specs/RULE_AUDIT.md
grep -q "| method |" specs/RULE_AUDIT.md
! grep -q "| protect | prompt only | *|" specs/RULE_AUDIT.md
bash -n bin/install.sh && test -x bin/install.sh
npm test
```

Then run the full spec 26 script. It must print `SPEC 26 PASSED`.
