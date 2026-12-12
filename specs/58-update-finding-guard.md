# Spec 58: Optional `proposalId` Guard on `audithelm_update_finding`

```yaml
id: "58-update-finding-guard"
status: "passed"
depends_on:
  - "53-proposals-validate"
estimated_steps: 5
target_files:
  - "src/mcp/audithelmTools.js"
  - "src/cli/audithelmCommand.js"
  - "src/core/proposals.js"
  - "test/audithelm.test.js"
  - "test/seoSkills.test.js"
  - "skills/growth-execute/SKILL.md"
  - "skills/seo-fix/SKILL.md"
  - "skills/seo-autofix/SKILL.md"
  - "skills/seo-verify/SKILL.md"
  - "templates/PROPOSAL.template.md"
  - "MASTER_PLAN.md"
  - "AGENTS.md"
  - "README.md"
  - "specs/manifest.json"
  - "specs/58-update-finding-guard.md"
```

Read `specs/COMMON_V4.md` first.

## Why

`AGENTS.md` HITL lane 3 allows `audithelm_update_finding` only inside `growth-execute`, only for the finding ids in `- **AuditHelm Finding:**`, and only with `In progress` plus notes. Today this rule is prompt text only. It is an external write, so it is a rule that protects the owner (spec 57 class `protect`).

## Owner decision (2026-12-11)

Add `proposalId` as an **optional** argument. A call without it keeps today's behavior, so existing callers do not break. A call without it is not checked. `AGENTS.md` asks to keep tool interfaces the same. An optional argument keeps the tool name, the other arguments, and the return shape unchanged.

## Required changes

1. **Tool argument.** Add `proposalId: z.string().regex(/^\d{3}$/).optional()` to `audithelm_update_finding` in `src/mcp/audithelmTools.js`. Add `--proposal NNN` to `pal-growth audithelm update-finding`. Add one sentence to the tool description: "With proposalId, the call is refused unless that proposal is APPROVED, names this findingId in AuditHelm Finding, and the change is status In progress and/or a note."
2. **Guard (before any network call).** When `proposalId` is given, load the proposal with `loadProposals` from spec 53 (workspace from `workspaceOf(ctx)`). Refuse with an `invalid_input` error, and make no API call, when any of these is true:
   - The proposal does not exist, or its `Status` is not `APPROVED`.
   - Its `AuditHelm Finding` line does not name `findingId`.
   - `status` is given and is not `In progress`.
   - `assignee` or `dismissReason` is given.
   - A `note` is given and is blank.
   - The proposal header (every line before the first `## ` heading) cannot be read safely: it has a code fence (``` or ~~~ at the start of a line, also after `>` or a list marker; fence marks inside a whole-line comment or inside text are harmless), an HTML comment that is not a whole-line block with nothing after its end, or a `- **Label:**` line indented 4 or more columns. `canExecute` and `growth_proposals_validate` (rule `unreadable-header`) refuse the same headers.
   The error message names the failed condition.
3. **Callers.** `growth-execute`, and `seo-fix`, `seo-autofix`, and `seo-verify` when `growth-execute` runs them, always pass `proposalId`. `PROPOSAL.template.md` (the scoped-write line from spec 52) says that the call passes `proposalId`. Keep the `growth-propose` ban unchanged.
4. **Docs.** `MASTER_PLAN.md`, `README.md` (CLI flag), and `AGENTS.md` HITL lane 3 ("passes `proposalId`; the tool refuses out-of-scope writes").
5. **Tests.** In `test/audithelm.test.js`, with a mocked `fetch`: each refusal case makes zero calls; one valid call makes one call; a call without `proposalId` behaves as before. Add spec 58 needles to `test/seoSkills.test.js` for `proposalId` in `growth-execute` and `seo-fix`. Keep every existing needle at the same strength.

## Signs of Success

```bash
set -euo pipefail
grep -q "proposalId" src/mcp/audithelmTools.js
grep -q "proposalId" skills/growth-execute/SKILL.md
grep -q "proposalId" skills/seo-fix/SKILL.md
bash -n bin/install.sh && test -x bin/install.sh
npm test
```

Then run the full spec 26 script. It must print `SPEC 26 PASSED`.
