# Spec 18: SaaS BOFU Blueprints

```yaml
id: "18-saas-blueprints"
status: "pending"
depends_on:
  - "17-playbooks"
estimated_steps: 5
target_files:
  - "templates/BLUEPRINTS.md"
  - "templates/STRATEGY.template.md"
  - "templates/CLAUDE.growth.md"
```

## Goal

Add locked blueprints for the B2B SaaS bottom-of-funnel page types that v2 lacks: `alternatives`, `integration`, `use-case`, and `pricing` (`specs/EVIDENCE_V3.md` B). Make tiers follow the playbook, not one fixed page type.

## Hard Constraints

1. Follow `specs/CHAIN.md` Run protocol and Guardrails.
2. Keep the 3 existing blueprints and the 5-step Mechanical Wiring Checklist. Match their format: purpose line, Locked Section Structure, JSON-LD notes.
3. Section content must trace to `EVIDENCE_V3.md` B (for example comparison/alternatives pages are "sales pages, not articles", linked from product and pricing; pricing shows a number or starting point, cost drivers, objections; checkable proof).
4. Blueprint names are exact: `alternatives`, `integration`, `use-case`, `pricing`. Specs 21 and 22 update the lists in `growth-propose`, `growth-execute`, and `PROPOSAL.template.md`.

## Required changes

1. **`BLUEPRINTS.md`:** add Blueprints 4–7. Each has a locked section list of 4–6 items:
   - `alternatives` — "[Competitor] alternatives": who switches and why, honest fit table, migration path, proof from switchers, FAQ + CTA. Needs a `<90d` dossier (same gate as `comparison`).
   - `integration` — "[Product] + [Tool]": what the integration does, setup steps with real UI, use cases, limits, CTA.
   - `use-case` — role or industry page: the job to be done, workflow with real product UI, proof from that segment, objections, CTA.
   - `pricing` — visible price or starting point, cost drivers (seats, usage), 3 tiers with the intended one distinct, what is excluded, contract/cancel/export/support FAQ, one primary CTA.
   - Update the wiring checklist list of blueprint names.
2. **`STRATEGY.template.md` section 1:** replace the fixed tier rows with: "Tiers come from `PLAYBOOKS.md -> <playbook> -> Tier 1 pages`." Example rows for b2b-saas (homepage, pricing, product, comparison/alternatives → Tier 1; integration, use-case → Tier 2; guides → Tier 3) and local-service (service pages → Tier 1).
3. **`CLAUDE.growth.md`:** the valid `Required Blueprint` list adds the 4 new names.

## Steps

1. Run the Run protocol steps 1–2. Read the 3 target files and `templates/PLAYBOOKS.md`.
2. Make the changes.
3. Run Signs of Success. Commit `feat(spec-18): add SaaS BOFU blueprints and playbook tiers`. Do the Handoff.

## Signs of Success

```bash
set -euo pipefail
for b in alternatives integration use-case pricing; do
  grep -qE "^## Blueprint [0-9]+: \`$b\`" templates/BLUEPRINTS.md || { echo "missing blueprint $b"; exit 1; }
  grep -qF "\`$b\`" templates/CLAUDE.growth.md || { echo "CLAUDE.growth missing $b"; exit 1; }
done
for b in landing-service comparison guide-aeo; do grep -qE "^## Blueprint [0-9]+: \`$b\`" templates/BLUEPRINTS.md || { echo "lost $b"; exit 1; }; done
grep -qF 'Mechanical Wiring Checklist' templates/BLUEPRINTS.md
grep -qF 'PLAYBOOKS.md' templates/STRATEGY.template.md || { echo "tiers not from playbook"; exit 1; }
grep -qF '<!-- pal-growth:start -->' templates/CLAUDE.growth.md && grep -qF '<!-- pal-growth:end -->' templates/CLAUDE.growth.md
echo "SPEC 18 PASSED"
```

## Handoff

Follow `specs/CHAIN.md` Handoff. Next: `19-seo-direction-realign`, file `specs/19-seo-direction-realign.md`.
