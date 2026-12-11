# Spec 53: Deterministic Proposal Validator (`pal-growth proposals validate` and `growth_proposals_validate`)

```yaml
id: "53-proposals-validate"
status: "pending"
depends_on:
  - "52-execute-only-seo-fixes"
estimated_steps: 7
target_files:
  - "src/core/proposals.js"
  - "src/cli/proposalsCommand.js"
  - "src/mcp/growthTools.js"
  - "src/mcp/server.js"
  - "bin/pal-growth.js"
  - "test/proposals.test.js"
  - "test/cliCommands.test.js"
  - "test/seoSkills.test.js"
  - "skills/growth-propose/SKILL.md"
  - "skills/growth-execute/SKILL.md"
  - "templates/PROPOSAL.template.md"
  - "MASTER_PLAN.md"
  - "AGENTS.md"
  - "README.md"
  - "specs/manifest.json"
  - "specs/53-proposals-validate.md"
```

Read `specs/COMMON_V4.md` first. Its rules apply to this spec too.

## Why

Today every proposal rule is prompt text in `SKILL.md` and `PROPOSAL.template.md`. The model reads the rule and must obey it. The harness study "Don't Train the Model, Evolve the Harness" (Niklaus, 2026) found that most gains came from deterministic code checks, and that code checks transfer across model families while prompt playbooks do not. pal-growth runs on Claude, Codex, and Pi. A code validator gives the same answer on each.

## Goal

Add one pure parser and validator for `proposals/*.md`. Expose it as a CLI command and as an MCP tool. `growth-propose audit` and the `growth-execute` entry gate call it and stop doing those checks by reading.

## Required changes

1. **Core module `src/core/proposals.js`.** Export `parseProposal(text, file)`, `loadProposals(dir)`, `validateProposals(list)`, and `canExecute(list, id, profileConfirmedAt, strategyConfirmedAt)`. The parser reads the `- **Label:** value` header lines and the `## ` sections. Keep every label exactly as `PROPOSAL.template.md` writes it (COMMON_V4 rule 3). No network, no writes.
2. **Static rules (one finding per broken rule, with `file`, `id`, `rule`, `message`):**
   - The id (`NNN` from the file name) is unique in `proposals/`.
   - `Status` is one of `DRAFT`, `APPROVED`, `SHIPPED_TEST`, `PUBLISHED`, `OWNER_DONE`, `MEASURED`, `REJECTED`.
   - `Status` is allowed for the `Type`: `off-site` and `tracker-task` never use `SHIPPED_TEST` or `PUBLISHED`; other types never use `OWNER_DONE`.
   - `Type` is one of the 8 values. `Goal Metric` is `clicks`, `conversions`, or `none`. `## Summary` is not empty.
   - `REJECTED` has a `Rejected Reason` that starts with `false positive:`, `duplicate of NNN:`, or `out of scope:`.
   - `tracker-task` has a valid `Tracker Type`. `off-site` and `tracker-task` have `Scoped Files: N/A` and `Owner steps:`.
   - Every id in `Depends on`, `Supersedes`, and `Reverts` exists. `Depends on` has no cycle.
   - `PUBLISHED`, `OWNER_DONE`, and `MEASURED` have a `Published:` date in `YYYY-MM-DD` form.
   - A snapshot cannot show a status *transition*. Do not try to check transitions in this spec.
3. **`canExecute`** returns `{ ok, reasons[] }`. It is `ok` only when the proposal is `APPROVED`, its `Type` is on-site, it has no `- **Stale:**` line, every `Depends on` id is `SHIPPED_TEST`, `PUBLISHED`, `MEASURED`, or `OWNER_DONE`, and the two `confirmedAt` values are present and equal. This is the same rule as `AGENTS.md` HITL lane 3.
4. **CLI.** Add `proposals` to `SUBCOMMANDS` in `bin/pal-growth.js`, plus `src/cli/proposalsCommand.js`: `pal-growth proposals validate [--json] [--dir <ws>]` and `pal-growth proposals can-execute <id> [--json] [--dir <ws>]`. Exit code 0 when clean or `ok`, 1 when not. Update the top-level help text.
5. **MCP.** Add `src/mcp/growthTools.js` with the read-only tools `growth_proposals_validate` and `growth_can_execute`. Register them in `src/mcp/server.js` with the existing `registerTool` pattern and add one line to `SERVER_INSTRUCTIONS`. This is a new tool family. Do not change any `audithelm_*` or `pal_seo_*` tool.
6. **Skills.** `growth-propose` `audit` scope item 7 ("Missing or invalid fields") and item 1 ("Broken proposal ID references") call `growth_proposals_validate` (CLI fallback: `pal-growth proposals validate --json`) and report its findings. Hygiene fixes stay with the model. `growth-execute` calls `growth_can_execute` first and hard-stops with the returned `reasons` when not `ok`. Keep both `SKILL.md` files near their current size (COMMON_V4 rule 6): replace the prose checks with the tool call, do not add both.
7. **Docs.** `MASTER_PLAN.md`, `README.md` (new CLI command and tools), and `AGENTS.md` (Repo Layout `src/` list and "Reusable surface" tool list).
8. **Tests.** `test/proposals.test.js` covers each rule in item 2 with one passing and one failing fixture, a dependency cycle, and each `canExecute` reason. Add a CLI case to `test/cliCommands.test.js`. Add spec 53 needles to `test/seoSkills.test.js` for the tool calls in both skills. Keep every existing needle at the same strength.

## Signs of Success

```bash
set -euo pipefail
test -f src/core/proposals.js && test -f src/mcp/growthTools.js
grep -q "growth_proposals_validate" skills/growth-propose/SKILL.md
grep -q "growth_can_execute" skills/growth-execute/SKILL.md
node bin/pal-growth.js --help | grep -q "proposals"
bash -n bin/install.sh && test -x bin/install.sh
npm test
```

Then run the full spec 26 script. It must print `SPEC 26 PASSED`.
