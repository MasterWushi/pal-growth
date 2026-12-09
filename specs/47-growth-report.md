# Spec 47: growth-report Monthly Scorecard Skill

```yaml
id: "47-growth-report"
status: "pending"
depends_on:
  - "46-indexnow"
estimated_steps: 7
target_files:
  - "skills/growth-report/SKILL.md"
  - "bin/install.sh"
  - "test/installScript.test.js"
  - "templates/CLAUDE.growth.md"
  - "MASTER_PLAN.md"
  - "AGENTS.md"
  - "README.md"
  - "specs/26-v3-verification.md"
```

Read `specs/COMMON_V4.md` first.

## Goal

Write the monthly client scorecard in the order of playbook section 6.6, from data that pal-growth already has. Unblocks G6.1, G6.7, G6.9, and M7.

## Required changes

1. **`skills/growth-report/SKILL.md`:** read-only on site code and proposals. It writes `.palsync/growth-reports/YYYY-MM.md`. Sections in the 6.6 order: goal metric (search leads from owner self-reported answers; never analytics tags), clicks and impressions versus the prior period (`audithelm_search_console`, and the `.palsync/growth-data/gsc-<date>.json` history from spec 39), non-branded clicks (`no data` until AuditHelm brief B2 ships), Core Web Vitals from field data only (`audithelm_dataforseo` `pageSpeed[]`, rules file), AI visibility (`no data` until spec 49), backlinks totals, shipped and measured proposals with verdicts (`proposals/`, `Decision Log`), checklist progress (`.palsync/growth-checklist.md` from spec 43), and next month's plan.
2. **Data-fault dates (G6.9):** list known Search Console data faults and Google updates in the period. The owner supplies them or the agent finds them with `web-research-mcp` and cites the URL. Never adjust numbers; only annotate them.
3. **AI settings line:** record the current robots.txt AI crawler rules (`pal-growth seo agentic`) and any snippet controls, so that a change in AI numbers has a cause on record.
4. **Sign-off (M7):** end with `QA sign-off: <name> <date>`, left empty. The skill never marks it. The owner sends the report; the skill never sends anything.
5. **Missing data:** every number names its source tool and period. A missing source prints `no data: <reason>`. Never estimate.
6. **Install and lists:** add `growth-report` to the workflow skill loop in `bin/install.sh`, `test/installScript.test.js`, spec 26 `SKILLS` (and change the skill count in spec 26 section 1 from 14 to 15), `README.md`, `MASTER_PLAN.md`, and `AGENTS.md`. Add `.palsync/growth-reports/` to the context lists. Stay at 450 words or fewer in the managed block; shorten another line if needed.
7. **Scope boundary:** `growth-export` stays the tracker export. `growth-report` does not write `.xlsx`.

## Signs of Success

```bash
set -euo pipefail
head -4 skills/growth-report/SKILL.md | grep -q "^name: growth-report$"
for f in bin/install.sh test/installScript.test.js README.md AGENTS.md MASTER_PLAN.md specs/26-v3-verification.md; do grep -q "growth-report" "$f"; done
grep -q "ls skills | wc -l)\" -eq 15" specs/26-v3-verification.md
grep -q "QA sign-off" skills/growth-report/SKILL.md
grep -qi "no data" skills/growth-report/SKILL.md
[ "$(wc -w < templates/CLAUDE.growth.md)" -le 450 ]
npm test
```

Then run the full spec 26 script. It must print `SPEC 26 PASSED`.
