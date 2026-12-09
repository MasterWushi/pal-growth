# Spec 49: AI Visibility Panel

```yaml
id: "49-ai-visibility-panel"
status: "pending"
depends_on:
  - "48-audithelm-playbook-tools"
estimated_steps: 5
target_files:
  - "skills/seo-geo/SKILL.md"
  - "skills/growth-measure/SKILL.md"
  - "skills/growth-report/SKILL.md"
  - "templates/WORKSHEETS.template.md"
  - "README.md"
  - "MASTER_PLAN.md"
```

Read `specs/COMMON_V4.md` first.

## Goal

Run the playbook AI visibility panel (Q5, G6.3 step 5) from the AuditHelm panel (brief B6), and use it in measurement.

## Start condition

AuditHelm ships brief B6 and A7, and spec 48 wires `audithelm_ai_visibility`.

## Required changes

1. **Prompt set:** add an "AI panel prompts" sheet to `templates/WORKSHEETS.template.md` (up to 20 prompts: brand, category, comparison, and problem prompts, from `.agents/product-marketing.md` customer words). The owner approves the list. A change starts a new panel version; never compare results across versions.
2. **`seo-geo`:** read the panel with `audithelm_ai_visibility`. Per engine report: named, cited, accurate (compare `descriptionText` with the brand facts sheet), and competitors named. An engine with `engineState: "unsupported"` prints `no data: engine not supported`.
3. **`growth-measure`:** the AI snapshot rule uses the panel `runAt` date. The rule "snapshot on or after `Published:`" stays.
4. **`growth-report`:** replace the AI visibility `no data` line with the panel summary.
5. **No paid run without an estimate:** a manual panel refresh gives a cost estimate first. **`README.md`, `MASTER_PLAN.md`:** document the panel.

## Signs of Success

```bash
set -euo pipefail
grep -qi "AI panel prompts" templates/WORKSHEETS.template.md
for f in skills/seo-geo/SKILL.md skills/growth-measure/SKILL.md skills/growth-report/SKILL.md; do grep -q "audithelm_ai_visibility" "$f"; done
grep -q "unsupported" skills/seo-geo/SKILL.md
npm test
```

Then run the full spec 26 script. It must print `SPEC 26 PASSED`.
