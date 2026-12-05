# Spec 16: Business Profile Gate

```yaml
id: "16-business-profile"
status: "pending"
depends_on:
  - "15-v2-verification"
estimated_steps: 6
target_files:
  - "skills/growth-init/SKILL.md"
  - "skills/seo-direction/SKILL.md"
  - "templates/STRATEGY.template.md"
```

## Goal

pal-growth asks what type of company it serves before it recommends anything. v2 assumes a local service business everywhere (`specs/EVIDENCE_V3.md` A.4). The main use is B2B SaaS, and it must work for any company.

## Hard Constraints

1. Follow `specs/CHAIN.md` Run protocol and Guardrails.
2. Use the profile file format, enum values, and the **Business profile rule** in `specs/CHAIN_V3.md` exactly.
3. One source of truth: `.palsync/growth-profile.json`. Never write the profile into `.agents/product-marketing.md` (the external `product-marketing` skill owns it).
4. Ask one grouped question (4 fields, with the enum choices). Do not ask field by field.
5. Each skill stays under 200 lines.

## Required changes

1. **`growth-init`:**
   - New step between Step 0 Preflight and Step 1 Product marketing: "Business profile". If `.palsync/growth-profile.json` is missing, ask the grouped question, show the answer back, and write the file. Add it to the resume table (artifact: the file; check: valid JSON with all 4 fields and `confirmedAt`).
   - Step 1: tell `product-marketing` the business type. Record "services and service areas" only when `businessType` is `local-service`; otherwise record products, ICP, and market.
   - Remove the rule that the location must come from the service area for every business.
2. **`seo-direction`:**
   - Step 1 gets item 0: apply the **Business profile rule** (canonical text). Hard stop only if the owner does not answer.
   - Step 3 **Location rule**: take the location from `market` in the profile. `local-service` keeps the most specific level the tool supports. Every other type uses `market.value` at country level (or the main country for `global`). Remove "If no service area is recorded, ask the owner once".
   - Step 3 seeds: "services × service areas" applies only to `local-service`. Other types seed from products, use cases, integrations, and competitor names in `product-marketing.md`.
   - Step 8 metadata header: `Site Archetype` → `Business Type`.
3. **`STRATEGY.template.md`:** `Site Archetype` becomes `Business Type` and reads: `<from .palsync/growth-profile.json: businessType / salesMotion>`. `Primary Conversion Goal` reads from `primaryConversion`.

## Steps

1. Run the Run protocol steps 1–2. Read the 3 target files and `specs/CHAIN_V3.md`.
2. Make the changes. Keep the style of the other skills.
3. Run Signs of Success. Commit `feat(spec-16): ask business type before recommendations`. Do the Handoff.

## Signs of Success

```bash
set -euo pipefail
for f in skills/growth-init/SKILL.md skills/seo-direction/SKILL.md; do
  grep -qF '.palsync/growth-profile.json' "$f" || { echo "$f: no profile file"; exit 1; }
  [ "$(wc -l < "$f")" -le 200 ] || { echo "$f too long"; exit 1; }
done
for s in businessType salesMotion primaryConversion market b2b-saas local-service; do
  grep -qF "$s" skills/growth-init/SKILL.md || { echo "growth-init missing: $s"; exit 1; }
done
grep -qF 'PLAYBOOKS.md' skills/seo-direction/SKILL.md || { echo "seo-direction: no playbook load"; exit 1; }
! grep -qF 'If no service area is recorded, ask the owner once' skills/seo-direction/SKILL.md || { echo "old location rule"; exit 1; }
grep -qF 'Business Type' templates/STRATEGY.template.md || { echo "template not updated"; exit 1; }
! grep -qF 'Site Archetype' templates/STRATEGY.template.md skills/seo-direction/SKILL.md || { echo "old archetype field"; exit 1; }
echo "SPEC 16 PASSED"
```

## Handoff

Follow `specs/CHAIN.md` Handoff. Next: `17-playbooks`, file `specs/17-playbooks.md`.
