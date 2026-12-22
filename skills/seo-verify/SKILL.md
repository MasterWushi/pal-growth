---
name: seo-verify
description: "/seo-verify [findingId]: after an approved push, refresh baseline, recheck, log. Use when the owner approved a push and wants the recheck. Not for fixing findings (use seo-fix inside growth-execute)."
---

# seo-verify: after an approved push

Follow `../palbuilder-seo/references/seo-rules.md`. Optional argument: the AuditHelm `findingId`. Run this
only after the user approved and completed a push for this site. If that is not clear, ask.

1. Linked-site check: see `../palbuilder-seo/references/seo-rules.md` → `## Linked-site check (first step of every SEO skill)`; if unlinked, stop and tell the user to run `/audithelm-init`.
2. Refresh the baseline:
   `pal-growth seo drift --snapshot --baseline .palsync/seo-baseline.json --dir . --json`. Report the
   route count.
3. `audithelm_recheck` (CLI: `pal-growth audithelm recheck --json`). This queues a paid check and runs only
   as this post-push step, after the one consent per run in `seo-rules.md` (ask here if no earlier step asked). If it
   returns `state: "already_running"`, report that and continue; it is not an error.
4. AuditHelm write scope: call `audithelm_update_finding` only inside a `growth-execute` run,
   and only for a `findingId` named in that proposal's `- **AuditHelm Finding:**`. Outside
   `growth-execute` (for example a standalone Stage 1 checklist tick), make no AuditHelm finding write
   and report the note text to the owner instead. Inside that scope, if a `findingId` is given:
   `audithelm_update_finding {findingId, proposalId, note: "pal-growth: <change summary: files, what changed, push date, recheck state>"}` always passing `proposalId` (this proposal's id).
   Keep the status unchanged (`In progress` plus notes only; never `Dismissed` or `Resolved`).
   Never set `Resolved` or `Dismissed` here; the AuditHelm recheck resolves the finding.
5. Reach and depth: run `pal-growth seo reach --origin <test instance URL> --json` and
   `pal-growth seo reach --origin <production URL> --json` (read-only; at most 60 requests each), and
   `pal-growth seo depth --json --dir .` after edits. Report blocked bots, redirect chains, certificate
   days left, orphans, and pages deeper than 3 clicks.
6. Append the change summary to `.palsync/seo-reports/YYYY-MM-DD-seo-verify.md`.
7. Checklist: in `.palsync/growth-checklist.md`, set a Stage 1 item to `done` only when a check in this run
   proves its playbook "Done when" test. Write the command or tool result and the date. Update the same item in AuditHelm in the same step (`skills/palbuilder-seo/references/seo-rules.md` -> `AuditHelm Playbook checklist`). Never tick an item
   from inspection alone. A row whose ID is in `## Retired items` of `.agents/growth-templates/CHECKLIST.template.md` is set to `N/A` with Evidence `retired, see <ID>`; its replacement ID (`Replaced by`, or nothing when `-`) is ticked only when its own Done-when evidence and stage ownership are met.
