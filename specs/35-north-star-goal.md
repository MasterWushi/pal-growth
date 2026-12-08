# Spec 35: North-Star Goal (Clicks and Conversions)

```yaml
id: "35-north-star-goal"
status: "pending"
depends_on:
  - "34-repo-cleanup"
estimated_steps: 6
target_files:
  - "MASTER_PLAN.md"
  - "templates/CLAUDE.growth.md"
  - "templates/PROPOSAL.template.md"
  - "templates/STRATEGY.template.md"
  - "templates/PLAYBOOKS.md"
  - "skills/seo-direction/SKILL.md"
  - "skills/growth-propose/SKILL.md"
  - "skills/growth-measure/SKILL.md"
  - "README.md"
  - "specs/26-v3-verification.md"
```

Read `specs/COMMON_V4.md` first.

## Goal

Give pal-growth one goal. All work must increase one of two numbers:

- **Clicks:** clicks from Google search to the site (AuditHelm GSC data).
- **Conversions:** visitors from search who become leads or customers.

Use the existing scoring and measuring steps. Do not add a separate layer.

## Measurement (until first-party analytics is ready)

- **Clicks:** AuditHelm GSC clicks for the period.
- **Conversions:** the leads that the owner reports, where the "How did you hear about us?" answer is a search source (Google, search, AI assistant). This is the self-reported attribution that the analytics rule permits.
- **Conversion rate:** search leads ÷ GSC clicks for the same period.
- When the owner gives no lead count, write `no data: conversions (owner did not report search leads)`. Never estimate it.
- When the first-party analytics source is recorded and configured (analytics rule), it replaces the owner count. Do not build that switch now. Write one sentence that says where it will go.

## Required changes

1. **`MASTER_PLAN.md`:** add a `North Star` section near the top with the two numbers, the interim measurement above, and the rule "every proposal names the number it moves".
2. **`templates/CLAUDE.growth.md`:** add one short line: `Goal: every proposal must raise search clicks or conversions from those clicks.` Stay at 450 words or fewer.
3. **`templates/PROPOSAL.template.md`:** add `- **Goal Metric:** <clicks | conversions>` after `Type`. `Success Metric` must name the goal metric. A leading signal (rank, impressions, links, AI citations) is allowed only with a `Leads to:` sentence that says how it moves clicks or conversions.
4. **`templates/STRATEGY.template.md`:** add `## North Star` before section 1: a baseline table (period, GSC clicks, search leads, conversion rate, source, date) and a target line. `seo-direction` fills it on each run and asks the owner once for the search-lead count of the last 28 days.
5. **`skills/growth-propose/SKILL.md`:** Impact basis is expected extra clicks or extra conversions per 28 days. A proposal that moves neither gets Impact 1 and a `Goal Metric` of `none`; list it last in the index with the note `does not move clicks or conversions`. Index gets a `Goal Metric` column.
6. **`skills/growth-measure/SKILL.md`:** compute the verdict on the goal metric (clicks: GSC clicks before vs after for the target page and queries; conversions: owner-reported search leads before vs after). Ask the owner for the search-lead count once per run, not once per proposal. Update the `## North Star` baseline table with a new row.
7. **`templates/PLAYBOOKS.md`:** for each business type, state how its KPIs map to clicks and conversions (for example, local-service: calls and form leads are conversions).
8. **`README.md`:** add the goal and the interim measurement in 3 sentences or fewer.
9. **`specs/26-v3-verification.md`:** add the checks below.

## Signs of Success

```bash
set -euo pipefail
grep -q "Goal Metric" templates/PROPOSAL.template.md
grep -q "Goal Metric" skills/growth-propose/SKILL.md
grep -q "Goal Metric" skills/growth-measure/SKILL.md
grep -q "## North Star" templates/STRATEGY.template.md
grep -qi "north star" MASTER_PLAN.md
grep -qi "search leads" skills/growth-measure/SKILL.md
grep -qi "clicks" templates/CLAUDE.growth.md
[ "$(wc -w < templates/CLAUDE.growth.md)" -le 450 ]
```
