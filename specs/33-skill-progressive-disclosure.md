# Spec 33: Skill Progressive Disclosure

```yaml
id: "33-skill-progressive-disclosure"
status: "passed"
depends_on:
  - "32-lean-managed-block"
estimated_steps: 4
target_files:
  - "specs/33-skill-progressive-disclosure.md"
  - "skills/growth-execute/SKILL.md"
  - "skills/growth-measure/SKILL.md"
  - "skills/seo-direction/SKILL.md"
  - "templates/PROPOSAL.template.md"
  - "templates/STRATEGY.template.md"
  - "specs/manifest.json"
```

## Goal

Cut the tokens that a skill loads on each run. Move rarely used branches into the existing templates. Leave a one-line "read X only when Y" pointer in the skill. Remove wording that repeats across sections of one skill.

## Hard Constraints

1. Do not change behavior, gates, statuses, or names. Do not add shipped files or skills.
2. Keep each `SKILL.md` frontmatter `name` equal to the directory name.
3. Keep every token that the spec 26 script checks in the files it checks.
4. Never run `bin/install.sh` in the repo root.

## Required changes

| Branch | From | To |
| --- | --- | --- |
| `new-page` blueprint and wiring pre-pass | `growth-execute` (steps duplicated) | `templates/BLUEPRINTS.md` (Mechanical Wiring Checklist already holds them); pointer left |
| Revert execution (`Reverts:`) | `growth-execute` | `templates/PROPOSAL.template.md` -> `Revert Execution` |
| Revert proposal writing on a `loss` | `growth-measure` | `templates/PROPOSAL.template.md` -> `Revert Proposal Writing` |
| Keyword store format, cost rule, sprint refresh, tool-missing branch | `seo-direction` Step 3 | `templates/STRATEGY.template.md` -> `Keyword Discovery Reference` |

Duplicate wording removed: repeated backup, retry-cap, and `ui-replicate` text in `growth-execute`; the context-boundary and safe-CLI text in `seo-direction`; the repeated bulk-data text in `seo-direction` Step 2.

Not moved: Restore on Failure in `growth-execute`. It is a safety procedure that must be in context when a gate fails for the third time, and it is short.

## Signs of Success

Run the spec 26 script. It must print `SPEC 26 PASSED`.
