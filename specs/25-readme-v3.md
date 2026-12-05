# Spec 25: README v3

```yaml
id: "25-readme-v3"
status: "pending"
depends_on:
  - "24-installer-and-rules"
estimated_steps: 4
target_files:
  - "README.md"
```

## Goal

The README matches v3: business profile first, playbooks, new page types and proposal types, scores and forecasts, and the `growth-measure` step.

## Hard Constraints

1. Follow `specs/CHAIN.md` Run protocol and Guardrails.
2. Doc Sync rule (`AGENTS.md`): list every installed skill, template, env var, onboarding step, and sprint step.
3. Plain language. No claim that is not in the skills or in `specs/EVIDENCE_V3.md`.

## Required changes

1. Installed files: 5 skills (add `growth-measure`), 5 templates (add `PLAYBOOKS.md`).
2. Onboarding: `growth-init` asks the business profile first (type, sales motion, primary conversion, market). Supported playbooks: `b2b-saas`, `local-service`; other types use `generic` (no type-specific evidence yet).
3. Sprint loop: `seo-direction` → `growth-propose` (scored, forecast proposals) → owner approves → `growth-execute` (test instance) → owner publishes → `growth-measure` after 28 days → learnings.
4. Proposal types: add `cro-update` and `off-site`; blueprints: add `alternatives`, `integration`, `use-case`, `pricing`.
5. Data and analytics: the **Analytics rule** in plain words; the first-party analytics source is coming and will be used once configured; AuditHelm GSC caps (25 queries, 25 pages, 100 pairs) and what they mean for measurement.
6. Companion files: `.palsync/growth-profile.json`, `.palsync/growth-keywords.json` (commit), `.palsync/growth-data/` and `proposals/.work/` (can be git-ignored), `.palsync/growth-runs/`.

## Steps

1. Run the Run protocol steps 1–2. Read `README.md` and the 5 skills' frontmatter.
2. Update the README.
3. Run Signs of Success. Commit `feat(spec-25): README for v3 profile, playbooks, and measurement`. Do the Handoff.

## Signs of Success

```bash
set -euo pipefail
f=README.md
for s in growth-init seo-direction growth-propose growth-execute growth-measure PLAYBOOKS.md BLUEPRINTS.md STRATEGY.template.md PROPOSAL.template.md CLAUDE.growth.md PAL_GROWTH_PROVIDERS PAL_GROWTH_DIR growth-profile.json b2b-saas local-service generic cro-update off-site alternatives integration use-case pricing 'first-party analytics' '28 days' 'growth-data'; do
  grep -qF "$s" "$f" || { echo "README missing: $s"; exit 1; }
done
echo "SPEC 25 PASSED"
```

## Handoff

Follow `specs/CHAIN.md` Handoff. Next: `26-v3-verification`, file `specs/26-v3-verification.md`.
