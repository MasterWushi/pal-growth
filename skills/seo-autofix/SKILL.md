---
name: seo-autofix
description: "/seo-autofix: growth-execute Pass A sub-step only, for one APPROVED proposal; never run standalone. Use when growth-execute invokes it to fix safe items."
---

# seo-autofix: fix the proposal's safe AUTO items, recommend the rest (growth-execute Pass A only)

**Entry gate:** Run only when `growth-execute` invokes this skill for one proposal whose
`**Status:**` is `APPROVED` (proposal id given). Scope is that proposal's Pass A and its
`Scoped Files` only. If called any other way (the owner types `/seo-autofix` directly), make
no edits and no push: tell the owner to run `/growth-propose`, approve the proposal, then
`/growth-execute`. Never run a site-wide autonomous pass outside a proposal.

Follow `../palbuilder-seo/references/seo-rules.md` and `../palbuilder-seo/references/seo-autofix-classes.md`.

`growth-execute` owns the backup, the Step 2 gates, the 3-attempt cap, the single test-instance
push, and `SHIPPED_TEST` status. This skill does the edits, the local checks, and its Lighthouse
diagnosis, then returns results to `growth-execute`; it does not push, back up, or set proposal
status itself.

1. **Site and check.** Linked-site check: see `../palbuilder-seo/references/seo-rules.md` → `## Linked-site check (first step of every SEO skill)`; if unlinked, stop and tell the user to run `/audithelm-init`. Read `.palsync/seo-context.md`. Use the latest check. If there is no check or
   it is older than 7 days, ask the user once before `audithelm_recheck` (the one consent point in `seo-rules.md`; it queues a paid check).
   After a recheck, stop until it completes; `state: "already_running"` is not an error.
2. **Gather.**
   - `audithelm_triage {all: true}`: all failing results and active findings.
   - `audithelm_requirements {reqIds: [...]}` for the failing reqIds (how to fix each rule).
   - `audithelm_crawl_pages`, `audithelm_page_facts`, `audithelm_link_checks` (broken links only).
   - `audithelm_dataforseo` and `audithelm_striking_distance` (data rules in the rules file).
   - CLI fallback: `pal-growth audithelm triage|requirements|crawl-pages|page-facts|link-checks|dataforseo|striking-distance --json`.
   If a fix-data tool reports that AuditHelm must be updated, say so and continue with the rest.
3. **Classify** every failing result and finding as AUTO or HUMAN with the allow-list in
   `seo-autofix-classes.md`. Unsure → HUMAN.
4. **AUTO.** Apply every AUTO fix inside the proposal's Pass A scope (`Scoped Files`) in this
   pal's files without asking (the owner approved the proposal). Then run:
   - `pal-growth seo lint --dir . --domain <linked host> --json`
   - `pal-growth seo schema --dir . --json`
   - `pal-growth seo agentic --dir . --json` when robots.txt or llms.txt changed
     (no local check covers the sitemap; `pal_seo_audit` checks it after the test push)
   - Drift guard: see `../palbuilder-seo/references/seo-rules.md` → `## Drift guard (pre-push)`; AUTO edits are expected changes.
   Lint, schema, or agentic `errors`, an unintended drift row, or a push-gate BLOCK stops the
   return: revert or fix that change and run the checks again. When all pass, return the edits
   to `growth-execute` with no per-diff approval. Do not push yourself: `growth-execute` makes
   the single `pal_push` to the test instance at its Step 2 gate 2 (never production; a human
   deploys it). For each fixed finding named in the proposal's `- **AuditHelm Finding:**`:
   `audithelm_update_finding {findingId, proposalId, status: "In progress", note: "pal-growth: autofix: <change>"}` always passing `proposalId` (this proposal's id).
   Only inside this `growth-execute` run; never set `Dismissed` or `Resolved`.
5. **Lighthouse loop.** `growth-execute` owns each push and each rerun between rounds; this skill only returns fixes to it (it does not push, and it does not rerun the audit on its own to trigger a push). `growth-execute` runs `pal-growth seo audit --json` (or `pal_seo_audit`) at its Step 2 gate 5 after each push and passes the result here; do not run it again.
   It runs Lighthouse on the test instance for every page with status 200. The fields are under
   `envelope` in the `--json` output. `envelope.lighthouse.lowest` is the lowest score (0-100) per
   category. `envelope.lighthouse.pages[<page>]` has the category scores, the `failed` count, and
   the `report` path, or `skipped` and `reason`. Each failed audit is an `envelope.diagnostics` row
   with `code: "lighthouse:<audit-id>"` (max 8 per page). When Lighthouse is disabled or skipped
   for the whole run, `envelope.lighthouse` is `{ skipped: true, reason }`: report the reason and
   make no Lighthouse fixes. The full reports are
   in `.palsync/lighthouse/`: when you need more detail, or a page has more than 8 failed audits,
   read the `audits` in its `.report.json` with score < 0.9. Lighthouse is advisory:
   it never blocks a push. The target is every
   category on every page >= 95. For each failed audit, classify it with `seo-autofix-classes.md`:
   apply the AUTO technical fixes, run the step 4 checks, and return them to `growth-execute`;
   `growth-execute` owns the re-push to the test instance and the rerun of the audit, and this skill only
   returns fixes. Stop after 3 rounds (the
   `growth-execute` 3-attempt cap governs), when every score is >= 95, or when no score improved in a round. A page with
   `skipped` in `lighthouse.pages` gets no fixes; report its `reason`. Failed audits that need a claim or
   content change are HUMAN: add them to step 6.
6. **HUMAN.** Diff and rubric: see `../palbuilder-seo/references/seo-rules.md` → `## Rule 1: fix-forward diff gating` and `## Rule 2: 4-field recommendation rubric` (`FILE / ISSUE / PROPOSED DIFF / WHY`); write one recommendation per item. Do not apply them. Items outside
   the APPROVED proposal's scope need a new proposal: ask the user which to send to
   `/growth-propose` with the structured question tool (multi-select), and report the rest to
   `growth-execute` as not applied. An item already written in the APPROVED proposal's diff is
   covered by that approval: apply it, run the step 4 checks again, and return it to
   `growth-execute` (which pushes).
7. **Report.** Write `.palsync/seo-reports/YYYY-MM-DD-autofix.md`: the AUTO changes with their
   finding ids, the HUMAN items with status `approved` or `pending`, the final Lighthouse scores
   per page, the rounds used, and the Lighthouse audits that still fail. Remind the user they
   will deploy in PalBuilder after the production publish. `growth-execute` runs `/seo-verify`
   at its Step 2 gate 4; this skill does not run it.
