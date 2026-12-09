# Spec 48: MCP Tools for the AuditHelm Playbook Data

```yaml
id: "48-audithelm-playbook-tools"
status: "pending"
depends_on:
  - "47-growth-report"
estimated_steps: 8
target_files:
  - "src/core/audithelm.js"
  - "src/mcp/audithelmTools.js"
  - "src/cli/audithelmCommand.js"
  - "test/audithelm.test.js"
  - "specs/AUDITHELM_CONTRACT.md"
  - "skills/seo-direction/SKILL.md"
  - "skills/growth-report/SKILL.md"
  - "AGENTS.md"
  - "README.md"
```

Read `specs/COMMON_V4.md` first.

## Goal

Expose in pal-growth each AuditHelm action from `specs/AUDITHELM_PLAYBOOK_BRIEF.md` when AuditHelm ships it.

## Start condition

Do step 1 now. Do each other step only after AuditHelm ships the action and `specs/AUDITHELM_CONTRACT.md` records it with the Audithelm-V1 commit. Mark this spec `passed` when Tier A (A1-A7) and B5 are wired. Wire later actions as plain `feat(audithelm):` commits.

## Required changes

1. **`audithelm_reports`** (brief A8): the `listReports` action exists today (`Audithelm-V1/workflows/api.js:101`). Add the client call, the MCP tool, a `pal-growth audithelm reports` subcommand, and a test.
2. **Tier A:** add `window` to `audithelm_search_console` (A1) and print the device, country, and search appearance samples (A2). Add `audithelm_gsc_daily` (A3), `audithelm_index_status` (A4), and `audithelm_ai_visibility` (A7). Add the new `audithelm_dataforseo` fields (A5, A6) to its description and CLI formatter.
3. **B5:** `audithelm_backlinks`. Paid: the tool description says so, and the skills give a cost estimate before a `refresh: true` call.
4. **Tests:** one fixture test per tool in `test/audithelm.test.js`, the same style as the CrUX test.
5. **Skills:** remove the "not exposed yet (pending AuditHelm API work)" note from `seo-direction` step 3 for each field that ships. `growth-report` uses A1 windows and A7 when they exist.
6. **`AGENTS.md`, `README.md`:** add each tool to the AuditHelm tool list.

## Signs of Success

```bash
set -euo pipefail
for f in src/mcp/audithelmTools.js README.md AGENTS.md; do grep -q "audithelm_reports" "$f"; done
grep -q "audithelm_ai_visibility" src/mcp/audithelmTools.js
grep -q "audithelm_backlinks" src/mcp/audithelmTools.js
if grep -q "not exposed yet" skills/seo-direction/SKILL.md; then echo "seo-direction still has the not-exposed note"; exit 1; fi
npm test
```

Then run the full spec 26 script. It must print `SPEC 26 PASSED`.
