# Spec 37: Proposal Hygiene (Tracker Tasks, False Findings, Safe Delete, Stale Proposals)

```yaml
id: "37-proposal-hygiene"
status: "pending"
depends_on:
  - "36-plain-language-proposals"
estimated_steps: 8
target_files:
  - "templates/PROPOSAL.template.md"
  - "skills/growth-propose/SKILL.md"
  - "skills/growth-execute/SKILL.md"
  - "skills/growth-measure/SKILL.md"
  - "skills/growth-export/SKILL.md"
  - "skills/seo-direction/SKILL.md"
  - "templates/CLAUDE.growth.md"
  - "MASTER_PLAN.md"
  - "AGENTS.md"
  - "README.md"
  - "specs/26-v3-verification.md"
```

Read `specs/COMMON_V4.md` first.

## Goal

Stop four problems from the client sessions: tracker work forced into `off-site`, false AuditHelm findings that come back after deletion, broken links after a deleted proposal, and open proposals that a strategy change made wrong.

## Required changes

1. **New `Type`: `tracker-task`.** Work for the team that is not a site edit and not owner marketing work (for example, a CRM change, a sales script, a team process).
   - Fields: `- **Tracker Type:** <Bug | Feature | Task | ...>` (an allowed tracker type), no `Scoped Files` (`N/A`), `Owner steps:` required.
   - Lifecycle: same as `off-site` (`DRAFT` -> `APPROVED` -> `OWNER_DONE` -> `MEASURED`).
   - `growth-execute` never runs it. `growth-export` uses `Tracker Type` for the `Type` column.
   - It must still name a `Goal Metric` (spec 35).
   - Add it to the `Type` lists in the template, `growth-propose`, `growth-export`, `AGENTS.md`, `MASTER_PLAN.md`, and the spec 26 type check.
2. **False-finding list: `.palsync/growth-ignored-findings.json`** (target workspace state).
   - Entry: `findingId`, `reqId`, `url`, `reason`, `checkedOn`, `evidence` (what the live page showed).
   - Before `growth-propose` keeps an AuditHelm finding, it checks the live page (`audithelm_page_facts`, or a fetch of the live URL). If the live page disproves the finding, add an entry and skip it.
   - `growth-propose` skips findings in the list. It checks an entry again after 90 days. Findings line gets a `false positive` count.
   - Never call `audithelm_update_finding`.
3. **Safe delete.** Prefer `REJECTED` with a `Rejected Reason` that starts with `false positive:`, `duplicate of NNN:`, or `out of scope:`. A file delete is allowed only with `growth-propose delete NNN`, which:
   - Finds every reference to `NNN` (`Depends on`, `Supersedes`, `Reverts`, `STRATEGY.md` Decision Log, `proposals/README.md`, other proposal text) and fixes or removes each one.
   - Adds the finding to the false-finding list when the proposal came from AuditHelm and the reason is a false positive.
   - Writes a Decision Log row. Never reuses the id.
   - Refuses when the proposal is `SHIPPED_TEST` or later.
4. **Stale proposals.** Each new proposal records `- **Strategy Date:** <STRATEGY.md last update date>`.
   - When `seo-direction` changes a cluster tier, moves a cluster to `Do-Not-Chase`, changes a keyword target URL, or sees a newer `product-marketing.md` (git date) than the last run, it lists open `DRAFT`/`APPROVED` proposals that the change touches and adds `- **Stale:** <date> <plain reason>`.
   - `growth-execute` hard-stops on an `APPROVED` proposal with a `Stale:` line until the owner confirms it (remove the line) or rejects it.
   - `growth-propose` reports stale proposals in its summary.
5. **Docs:** update `MASTER_PLAN.md`, `README.md`, `AGENTS.md` (type list and lifecycle line), and the managed block only if a rule must hold outside a skill run.

## Signs of Success

```bash
set -euo pipefail
for f in templates/PROPOSAL.template.md skills/growth-propose/SKILL.md skills/growth-export/SKILL.md; do grep -q "tracker-task" "$f"; done
grep -q "Tracker Type" skills/growth-export/SKILL.md
grep -q "growth-ignored-findings.json" skills/growth-propose/SKILL.md
grep -q "delete NNN" skills/growth-propose/SKILL.md
grep -q "Stale:" skills/growth-execute/SKILL.md
grep -q "Stale:" skills/seo-direction/SKILL.md
grep -q "Strategy Date" templates/PROPOSAL.template.md
! grep -q "audithelm_update_finding(" skills/growth-propose/SKILL.md
```
