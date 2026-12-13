---
name: seo-fix
description: "/seo-fix <findingId>: growth-execute Pass A sub-step only, for one APPROVED proposal; never run standalone."
---

# seo-fix: one finding to a checked local fix (growth-execute Pass A only)

**Entry gate:** Run only when `growth-execute` invokes this skill for one proposal whose
`**Status:**` is `APPROVED` (proposal id given). Scope is that proposal's Pass A and its
`Scoped Files` only. If called any other way (the owner types `/seo-fix` directly), make
no edits and no push: tell the owner to run `/growth-propose`, approve the proposal, then
`/growth-execute`.

Follow `../palbuilder-seo/references/seo-rules.md`. Argument: the AuditHelm `findingId`. The AUTO/HUMAN
classes are in `../palbuilder-seo/references/seo-autofix-classes.md`; inside the same `growth-execute`
Pass A, `seo-autofix` handles the proposal's other AUTO items.

`growth-execute` owns the backup, the gates, the single test-instance push, and `SHIPPED_TEST`
status. This skill does the edits and the local checks below, then returns the diff and check
results to `growth-execute`; it does not push, back up, or run `/seo-verify` itself.

1. Linked-site check (rules file). If the site is not linked, stop and point to `/audithelm-init`.
2. `audithelm_triage` and find the finding in it. If it is absent, stop and say so.
3. Only inside this `growth-execute` run, and only when `findingId` matches the proposal's
   `- **AuditHelm Finding:**`, always passing `proposalId` (the proposal id given by `growth-execute`):
   `audithelm_update_finding {findingId, proposalId, status: "In progress", note: "pal-growth: fix in progress"}`.
   Never set `Dismissed` or `Resolved`; AuditHelm recheck resolves. On `invalid_input` or
   `unknown_action`, report the error (rules file) and continue locally.
4. Inspect the local files the finding concerns:
   - **JSON-LD** (`pal-growth seo schema --dir . --json`): fix syntax errors and missing required fields
     for `Organization`, `SoftwareApplication`, `FAQPage`, `BreadcrumbList` only (AUTO item 10 in
     `seo-autofix-classes.md`; other JSON-LD types are HUMAN). JSON-LD describes only
     what the page visibly shows. No `aggregateRating`/`review` without visible ratings on that page;
     name the visible element if you include one. Do not replace `${...}` values with literals.
   - **Crawl/head** (`audithelm_crawl_pages`, `pal-growth seo lint`): status, redirects, canonicals,
     titles, meta descriptions, H1s, sitemap.
   - **Content:** follow `.palsync/seo-context.md`; never invent facts (`TODO_FACT`).
5. Draft the fix as `FILE / ISSUE / PROPOSED DIFF / WHY` with the 4 rubric fields.
6. Apply the diff locally only, then run:
   - `pal-growth seo lint --dir . --domain <linked host> --json`
   - `pal-growth seo schema --dir . --json`
   - `pal-growth seo agentic --dir . --json` when robots.txt or llms.txt changed
   - the drift guard: `pal-growth seo drift --diff --baseline .palsync/seo-baseline.json --dir . --json`
     (rules file).

   `seo drift --diff` exits 1 on any change. Drift rows caused by your own edit do not block: review
   them. Block only on drift rows you did not intend (for example lost JSON-LD, title, canonical, or
   robots on pages you did not touch). If lint, schema, or agentic report `errors`, drift has an
   unintended row, or a push-gate BLOCK appears, fix or revert your local edit and report.
7. **Stop and return.** Show the diff and check results to `growth-execute`. Do not push, do not
   set the finding to `Resolved`, and do not run `/seo-verify <findingId>` yourself:
   `growth-execute` pushes once to the test instance (Step 2 gate 2) and runs `/seo-verify`
   at its gate 4.
