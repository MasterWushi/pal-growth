---
name: seo-verify
description: "/seo-verify [findingId]: after an approved push, refresh baseline, recheck, log."
---

# seo-verify: after an approved push

Follow `../palbuilder-seo/references/seo-rules.md`. Optional argument: the AuditHelm `findingId`. Run this
only after the user approved and completed a push for this site. If that is not clear, ask.

1. Linked-site check (rules file). If the site is not linked, stop and point to `/audithelm-init`.
2. Refresh the baseline:
   `pal-growth seo drift --snapshot --baseline .palsync/seo-baseline.json --dir . --json`. Report the
   route count.
3. `audithelm_recheck` (CLI: `pal-growth audithelm recheck --json`). This queues a paid check. If it
   returns `state: "already_running"`, report that and continue; it is not an error.
4. If a `findingId` is given:
   `audithelm_update_finding {findingId, note: "<change summary: files, what changed, push date, recheck state>"}`.
   Keep the status unchanged. Set `Resolved` only after the recheck shows the rule passing and the
   user agrees.
5. Append the change summary to `.palsync/seo-reports/YYYY-MM-DD-seo-verify.md`.
6. Checklist: in `.palsync/growth-checklist.md`, set a Stage 1 item to `done` only when a check in this run
   proves its playbook "Done when" test. Write the command or tool result and the date. Never tick an item
   from inspection alone.
