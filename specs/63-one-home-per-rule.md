# Spec 63: One Home per Rule

```yaml
id: "63-one-home-per-rule"
status: "pending"
depends_on:
  - "62-drift-and-conflict-fixes"
estimated_steps: 6
target_files:
  - "skills/growth-init/SKILL.md"
  - "skills/seo-direction/SKILL.md"
  - "skills/growth-propose/SKILL.md"
  - "skills/growth-execute/SKILL.md"
  - "skills/growth-measure/SKILL.md"
  - "skills/growth-report/SKILL.md"
  - "skills/seo-fix/SKILL.md"
  - "skills/seo-autofix/SKILL.md"
  - "skills/seo-geo/SKILL.md"
  - "skills/seo-verify/SKILL.md"
  - "skills/seo-migrate/SKILL.md"
  - "skills/palbuilder-seo/references/seo-rules.md"
  - "templates/PROPOSAL.template.md"
  - "templates/STRATEGY.template.md"
  - "templates/BLUEPRINTS.md"
  - "templates/PLAYBOOKS.md"
  - "templates/CLAUDE.growth.md"
  - "test/seoSkills.test.js"
  - "specs/manifest.json"
  - "specs/63-one-home-per-rule.md"
```

Read `specs/COMMON_V4.md` first (rule 7 superseded by spec 61).

## Why

The same rule exists in 3–9 places with different words. Reworded copies drift and conflict. Each rule gets one home; other places keep a one-line pointer that names the rule and its home.

## What

Move each rule below to its home. Keep the strictest correct wording. In each other place, leave one line: "<rule name>: see `<file>` → `<section>`."

| Rule | Home | Current copies (find all with `rg`) |
|---|---|---|
| Due reminder (identical ~110-word block) | `PROPOSAL.template.md` → new `### Due Reminder` reference section | `growth-init`, `seo-direction`, `growth-propose` |
| Competitor dossier < 90 days gate | `STRATEGY.template.md` → `Source Order & Freshness Rule` | `growth-init`, `seo-direction`, `growth-propose`, `growth-execute`, `BLUEPRINTS.md` |
| Never sum capped striking-distance rows | `STRATEGY.template.md` → `AuditHelm Telemetry Limits` | `seo-direction`, `growth-measure`, `growth-report`, other `STRATEGY.template.md` places |
| Paid-call cost estimate | `STRATEGY.template.md` cost rule, one formula: last comparable paid calls, ignore $0 cache hits, +50% buffer, report the actual cost afterward | `seo-direction` and any other skill |
| Content-brief pointer | One line at the top of `BLUEPRINTS.md` | 7 copies in `BLUEPRINTS.md` |
| Drift guard; `FILE / ISSUE / PROPOSED DIFF / WHY` rubric; linked-site check | `seo-rules.md` | `seo-fix`, `seo-autofix`, `seo-geo`, `seo-verify`, `seo-migrate` |
| Cross-type rules repeated in each `PLAYBOOKS.md` section (prioritization, CRO breakage, AI citation, 28-day windows) | One `## All Business Types` section at the top of `PLAYBOOKS.md` | Each type section |

Rules:
1. Do not change what any rule requires. Only move and merge text.
2. A skill that loses a copy keeps a pointer at the step where the rule applies.
3. Tests: for each moved rule, assert the rule text in its home and the pointer in each skill that had a copy. Where an existing needle pins a removed copy, replace it with these two needles in the same commit and list it in your report. Do not weaken any other needle.
4. Remove history and spec archaeology from skills where it gives no instruction (for example the worked example in `growth-propose` if it repeats rules; keep it if it is the only example of a format).
5. Report the word count of each changed skill before and after.

## Signs of Success

```bash
set -euo pipefail
test "$(rg -c 'Never measure or change a proposal' skills | wc -l)" -le 1
bash scripts/verify.sh
```

Then run the full spec 26 script. It must print `SPEC 26 PASSED`.
