# Spec 11: Proposal Run Hygiene and Analytics Rule

```yaml
id: "11-propose-run-hygiene"
status: "pending"
depends_on:
  - "10-proposal-status-field"
estimated_steps: 7
target_files:
  - "skills/growth-propose/SKILL.md"
  - "skills/seo-direction/SKILL.md"
  - "templates/PROPOSAL.template.md"
  - "templates/CLAUDE.growth.md"
  - "MASTER_PLAN.md"
  - "specs/MASTER_PLAN.md"
  - "AGENTS.md"
```

## Goal

Fix four behaviors seen in the MLC run:

1. Stage 1 visual/CRO checks were skipped. Every proposal said "Not assessed" with no reason.
2. The agent asked an open question ("which email is correct?") before it showed the proposals.
3. Hard stops on a missing prerequisite did not say which skill to run.
4. The rule "Assume no GA4" conflicts with MLC, which has `pages/google-analytics.html`.

---

## Hard Constraints

1. `growth-propose` stays read-only on site code. Baseline screenshots of the current test instance are read-only and allowed.
2. Keep the 3 widths `1440px`, `768px`, `390px`.
3. The analytics rule must still forbid `ab-testing` and `conversion-tracking`.

---

## Steps

1. Follow `specs/CHAIN.md` Run protocol steps 1–2.
2. **Stage 1 checks by type** in `growth-propose` Step 3:
   - `tier1-page-optimize`, `tier2-page-refresh`, `new-page`: baseline `screenshot` at the 3 widths and `/impeccable critique` are required before the proposal is written.
   - `tech-seo`, `template-update` with no visual change: write `N/A: <reason>` in `CRO / Visual Finding`.
   - Never write "Not assessed" with no reason. Update the template placeholder to say this.
3. **Reply order** in `growth-propose` Step 5: first the priority index with file links, then the list of `Owner decision needed` questions, then the approval reminder. Never ask an owner question before the index is shown.
4. **Prerequisite stops:** each hard stop in `seo-direction` and `growth-propose` names the file that is missing and the skill that makes it (`product-marketing`, `competitor-profiling`, `seo-direction`, or `growth-init`).
5. **Analytics rule**, canonical text: "Never add analytics tags or tools. If the site already has an analytics tag (for example GA4), do not use its data; AuditHelm and `web-research-mcp` are the only data sources. Never install or reference `ab-testing` or `conversion-tracking`." Replace "Assume no GA4 ..." in every target file.
6. Update `MASTER_PLAN.md` and `AGENTS.md` to match, then `cp MASTER_PLAN.md specs/MASTER_PLAN.md`.
7. Run Signs of Success, then commit and hand off.

---

## Signs of Success

```bash
set -euo pipefail
p=skills/growth-propose/SKILL.md
for s in 'N/A:' '1440px' '390px' 'critique' 'Owner decision needed' 'index'; do
  grep -qF "$s" "$p" || { echo "growth-propose missing: $s"; exit 1; }
done
grep -qiE 'before .*(question|ask)|never ask .*before' "$p" || { echo "reply-order rule missing"; exit 1; }
grep -qF 'N/A:' templates/PROPOSAL.template.md || { echo "template lacks N/A rule"; exit 1; }
! rg -n -i 'assume no GA4' skills templates MASTER_PLAN.md AGENTS.md || { echo "old GA4 rule remains"; exit 1; }
for f in skills/growth-propose/SKILL.md templates/CLAUDE.growth.md MASTER_PLAN.md AGENTS.md; do
  grep -qiF 'do not use its data' "$f" || { echo "new analytics rule missing in $f"; exit 1; }
  grep -qF 'conversion-tracking' "$f" || { echo "ban on conversion-tracking missing in $f"; exit 1; }
done
grep -qF 'product-marketing' skills/seo-direction/SKILL.md
cmp -s MASTER_PLAN.md specs/MASTER_PLAN.md || { echo "MASTER_PLAN copies differ"; exit 1; }
echo "SPEC 11 PASSED"
```

## Handoff

Follow `specs/CHAIN.md` Handoff. Next: `12-growth-init-skill`, file `specs/12-growth-init-skill.md`.
