# Spec 21: `growth-propose` Realign (Score, Forecast, New Types)

```yaml
id: "21-propose-realign"
status: "pending"
depends_on:
  - "20-context-hygiene"
estimated_steps: 8
target_files:
  - "skills/growth-propose/SKILL.md"
  - "templates/PROPOSAL.template.md"
```

## Goal

Each proposal follows the playbook, has an opportunity score and a forecast, and can be measured later. Off-site and conversion-only work get their own types. Design work runs only when a visual or CRO root cause needs it. Fixes `specs/EVIDENCE_V3.md` A.6, A.8 and applies D (prioritization, low-traffic CRO).

## Hard Constraints

1. Follow `specs/CHAIN.md` Run protocol and Guardrails.
2. Keep v2 rules: read-only on site code, atomicity, overlap check, reply order, `N/A: <reason>`, WEB page routing and widths.
3. Never invent a CTR curve. Use the site's own GSC CTR by position (from `.palsync/growth-data/` or `STRATEGY.md`). If the site has fewer than 20 GSC rows, write `Impact basis: playbook priority` instead.
4. Skill stays under 200 lines.

## Required changes (`growth-propose`)

1. **Profile and playbook gate.** Step 1 item 0: the **Business profile rule** (pointer to the `CLAUDE.md` block). Hard stop if the profile is missing and the owner does not answer.
2. **Scope follows the playbook.** `site-wide` checks in the playbook's Order of work (b2b-saas: breakage and AI crawler access → homepage/pricing/demo-trial path → BOFU pages → off-site → guides).
3. **New types:**
   - `cro-update` — one conversion change on one page or template (CTA, form, proof placement, pricing visibility, self-reported attribution field). Pass B only, plus Pass C only if the change is visual.
   - `off-site` — owner action outside the site (review profiles, GBP, listicles, digital PR, links). No `Scoped Files`; write `Owner steps:` instead. `growth-execute` never runs it.
   - New `Required Blueprint` values: `alternatives`, `integration`, `use-case`, `pricing`.
4. **Self-reported attribution check.** If the primary conversion form has no open-text "How did you hear about us?" field, write one `cro-update` proposal for it (source: `EVIDENCE_V3.md` B, SaaS measurement).
5. **AI crawler check** joins the `tech-seo` diagnostics (from `STRATEGY.md -> Off-Site & AI Visibility`).
6. **Pass C is scoped, not automatic.** A proposal gets Pass C only when its finding names a visual or CRO root cause. Otherwise write `Pass C: none (<reason>)`.
7. **Opportunity score.** Each proposal records Impact (1–5), Confidence (1–5: 5 = measured data, 3 = SERP or dossier evidence, 2 = heuristic only), Effort (1–5), and `Score = Impact × Confidence ÷ Effort`. Impact basis: `GSC: impressions × (site CTR at target position − current CTR)`, or `playbook priority` for BOFU/new pages with no data. The reply index sorts by Score.
8. **Forecast fields.** `Success Metric` (from the playbook's Primary KPIs or leading signals), `Forecast` (direction and range, or `unknown`), `Baseline` (current value and source, or `no data`), `Measure After` (default 28 days after publish).
9. **Overlap check** treats `DRAFT`, `APPROVED`, `SHIPPED_TEST`, `PUBLISHED`, and `OWNER_DONE` as open (`specs/CHAIN_V3.md` Lifecycle v3).

## Required changes (`PROPOSAL.template.md`)

- Header: Type list adds `cro-update | off-site`; Blueprint list adds the 4 new names; new lines `Score`, `Success Metric`, `Forecast`, `Baseline`, `Measure After`, and `Owner steps` (off-site only); `Published` (blank, set by `growth-measure`).
- Lifecycle comment: `DRAFT -> APPROVED -> SHIPPED_TEST -> PUBLISHED -> MEASURED` (off-site: `DRAFT -> APPROVED -> OWNER_DONE -> MEASURED`).
- New empty section `## Measurement` (filled by `growth-measure`).
- Pass C placeholder allows `none (<reason>)`.

## Steps

1. Run the Run protocol steps 1–2. Read both target files, `templates/PLAYBOOKS.md`, and `specs/CHAIN_V3.md`.
2. Make the changes.
3. Run Signs of Success. Commit `feat(spec-21): score, forecast, and type proposals by playbook`. Do the Handoff.

## Signs of Success

```bash
set -euo pipefail
f=skills/growth-propose/SKILL.md; t=templates/PROPOSAL.template.md
[ "$(wc -l < "$f")" -le 200 ] || { echo "skill too long"; exit 1; }
for s in cro-update off-site alternatives integration use-case pricing 'How did you hear about us?' 'AI crawler' 'Pass C: none' 'Impact × Confidence ÷ Effort' 'site CTR' 'playbook priority' 'Success Metric' 'Forecast' 'Measure After' 'SHIPPED_TEST' 'PUBLISHED' 'OWNER_DONE' 'PLAYBOOKS.md'; do
  grep -qF "$s" "$f" || { echo "skill missing: $s"; exit 1; }
done
for s in 'cro-update | off-site' alternatives integration use-case pricing '**Score:**' '**Success Metric:**' '**Forecast:**' '**Baseline:**' '**Measure After:**' '**Published:**' '## Measurement' 'PUBLISHED -> MEASURED' 'OWNER_DONE'; do
  grep -qF "$s" "$t" || { echo "template missing: $s"; exit 1; }
done
grep -qF -- '- **Status:** DRAFT' "$t"
echo "SPEC 21 PASSED"
```

## Handoff

Follow `specs/CHAIN.md` Handoff. Next: `22-execute-realign`, file `specs/22-execute-realign.md`.
