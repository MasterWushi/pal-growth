# Spec 09: One Problem, One Decision per Proposal

```yaml
id: "09-atomic-proposals"
status: "pending"
depends_on:
  - "08-seo-direction-keyword-research"
estimated_steps: 7
target_files:
  - "skills/growth-propose/SKILL.md"
  - "templates/PROPOSAL.template.md"
  - "MASTER_PLAN.md"
  - "specs/MASTER_PLAN.md"
```

## Goal

Stop proposals that bundle two issues. The unit of a proposal becomes **one problem and one yes/no decision for the reviewer**, not one page.

---

## Rule to write (canonical)

- One proposal = one root cause + one change the reviewer can approve or reject on its own.
- One proposal can touch many pages when one root cause causes the problem on all of them (for example, one template fix).
- Split into separate proposals when any of these differ: root cause, lane (SEO / Copy / Design), verification method, or an owner decision that blocks one part.
- Technical defects (H1 count, canonical, meta, schema, redirects, sitemap) are always their own `tech-seo` or `template-update` proposal. `tier1-page-optimize` and `tier2-page-refresh` hold only content/design work for **one keyword cluster** from `STRATEGY.md -> Keyword Universe`.
- Before writing, search open proposals (`DRAFT`, `APPROVED`) for the same scoped files and the same defect. If one exists, extend it or link it with `Depends on:`; never write a second proposal for the same defect.
- A part that waits on an owner fact (for example "which email is correct") is its own proposal with `Owner decision needed:` filled in.

MLC worked example (put it in the skill, short):
- 001 "One H1 and a canonical tag on every page" → `001` H1 count (template) + `00x` canonical tag (template).
- 002 "contact email + legal-page descriptions" → email fix (owner decision needed) + legal meta descriptions.
- 003 "home duplicate H1s + Utah County local signals" → H1s already in 001 (drop, link with `Depends on: 001`) + local-signals page optimize for one cluster.

---

## Steps

1. Follow `specs/CHAIN.md` Run protocol steps 1–2. Read `skills/growth-propose/SKILL.md` Step 4 and the proposal template.
2. Replace "one atomic issue, page, or template per proposal file" with the canonical rule above. Keep the `Type` list; restate `tier1-page-optimize`/`tier2-page-refresh` scope as one cluster, no technical defects.
3. Add the overlap check as a required step before writing each proposal.
4. Add the MLC worked example.
5. Template: add header fields `Depends on:` (`none` or proposal ids) and `Owner decision needed:` (`none` or the question). Add to `Target Keyword Cluster` that it names a cluster from `STRATEGY.md -> Keyword Universe` with its total volume (or `no data`).
6. Update `MASTER_PLAN.md` sections 3.3 and 3.7, then `cp MASTER_PLAN.md specs/MASTER_PLAN.md`.
7. Run Signs of Success, then commit and hand off.

---

## Signs of Success

```bash
set -euo pipefail
s=skills/growth-propose/SKILL.md; t=templates/PROPOSAL.template.md
! grep -qF 'one atomic issue, page, or template' "$s" || { echo "old atomicity rule remains"; exit 1; }
for p in 'one root cause' 'Depends on' 'Owner decision needed' 'Keyword Universe' 'one keyword cluster' 'tech-seo' 'MLC'; do
  grep -qiF "$p" "$s" || { echo "growth-propose missing: $p"; exit 1; }
done
for p in 'Depends on:' 'Owner decision needed:' 'Keyword Universe'; do
  grep -qF "$p" "$t" || { echo "template missing: $p"; exit 1; }
done
grep -qiF 'one root cause' MASTER_PLAN.md || { echo "MASTER_PLAN not updated"; exit 1; }
cmp -s MASTER_PLAN.md specs/MASTER_PLAN.md || { echo "MASTER_PLAN copies differ"; exit 1; }
echo "SPEC 09 PASSED"
```

## Handoff

Follow `specs/CHAIN.md` Handoff. Next: `10-proposal-status-field`, file `specs/10-proposal-status-field.md`.
