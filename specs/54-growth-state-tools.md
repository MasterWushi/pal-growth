# Spec 54: Code for the Profile Stamp, Due Reminder, and Calibration

```yaml
id: "54-growth-state-tools"
status: "passed"
depends_on:
  - "53-proposals-validate"
estimated_steps: 7
target_files:
  - "src/core/growthState.js"
  - "src/cli/proposalsCommand.js"
  - "src/mcp/growthTools.js"
  - "src/mcp/server.js"
  - "test/growthState.test.js"
  - "test/seoSkills.test.js"
  - "skills/growth-propose/SKILL.md"
  - "skills/seo-direction/SKILL.md"
  - "skills/growth-execute/SKILL.md"
  - "skills/growth-measure/SKILL.md"
  - "skills/growth-init/SKILL.md"
  - "templates/PROPOSAL.template.md"
  - "templates/STRATEGY.template.md"
  - "MASTER_PLAN.md"
  - "AGENTS.md"
  - "README.md"
  - "specs/manifest.json"
  - "specs/54-growth-state-tools.md"
```

Read `specs/COMMON_V4.md` first.

## Why

Three rules in `AGENTS.md` are arithmetic that the model does by reading: the `confirmedAt` hard stop, the "N proposals due for measurement" reminder, and the `Confidence -1` calibration rule. Code does arithmetic the same way on every model.

The calibration rule has a second problem. `growth-propose` reads the latest stored `Calibration` row (`<Type>: X/Y forecasts accurate`). A stored, derived number can go stale. The harness study had a bug of this kind: a stored score from an old formula promoted a worse candidate. The fix was to calculate again from the raw data. The raw data here is the verdict on each proposal, but `Forecast` is free text. So this spec adds one structured label.

## Goal

Add one module with three read-only functions, expose them as CLI and MCP tools, and make the skills call them.

## Required changes

1. **New label (COMMON_V4 rule 3 allows it here only).** Add `- **Forecast Accurate:** <yes | no | n/a>` to the `PROPOSAL.template.md` header, after `Forecast`. `growth-measure` writes it when it sets `MEASURED`: `yes` when the measured result matches the `Forecast` direction and range, `no` when it does not, `n/a` for `inconclusive`, `Forecast: unknown`, or `Goal Metric: none`.
2. **`src/core/growthState.js`** (reuses `loadProposals` from spec 53):
   - `profileStamp(ws)` returns `{ profileConfirmedAt, strategyConfirmedAt, match, reason }` from `.palsync/growth-profile.json -> confirmedAt` and `STRATEGY.md -> - **Profile confirmedAt:**`.
   - `dueForMeasurement(ws, today)` returns the due ids. Use the rule in `growth-propose` ("Due reminder"): `PUBLISHED` or `OWNER_DONE` and `today >= Published + Measure After`; a valid `## Measurement` `Next Check:` overrides that date rule in both directions, so the proposal is due only on/after `Next Check:` (and becomes due at `Next Check:` even before the date rule). `Measure After` is free text: read the first integer that comes before `day`. When it does not parse, use 28 days and add a warning.
   - `calibration(ws)` returns, for each `Type`, `{ accurate: X, measured: Y, adjust }` from the `Forecast Accurate` label on `MEASURED` proposals (`n/a` is not counted). `adjust` is `-1` when `Y >= 3` and `X/Y < 0.5`, else `0`. When no proposal of a `Type` has the label (proposals written before this spec), fall back to the latest `Calibration` row for that `Type` and mark `source: "decision-log"`.
3. **CLI.** `pal-growth proposals stamp|due|calibration [--json] [--dir <ws>] [--today YYYY-MM-DD]`.
4. **MCP.** Add read-only `growth_profile_stamp`, `growth_measure_due`, and `growth_calibration` to `src/mcp/growthTools.js`. Add one line each to `SERVER_INSTRUCTIONS`.
5. **Skills.**
   - `seo-direction`, `growth-propose`, and `growth-execute` call `growth_profile_stamp`. On `match: false`, `growth-propose` and `growth-execute` hard-stop; `seo-direction` re-scores Business Relevance and writes the new stamp. `growth-execute` gets the check through `growth_can_execute` from spec 53.
   - `growth-propose`, `seo-direction`, and `growth-init` Step 6 call `growth_measure_due` for the reminder line.
   - `growth-propose` uses `growth_calibration` for `adjust` and writes the same `Calibration: <Type> X/Y, Confidence -1` text in `Score`.
   - `growth-measure` keeps appending `Calibration` rows (they stay as the human-readable history), but takes `X/Y` from `growth_calibration` after it writes `Forecast Accurate`.
   - Replace the prose arithmetic with the tool call. Do not keep both.
6. **Docs.** `STRATEGY.template.md` note on Calibration rows, `MASTER_PLAN.md`, `README.md`, and `AGENTS.md` (Measurement rule and Learning loop rule name the tools).
7. **Tests.** `test/growthState.test.js` covers: stamp match, mismatch, and each missing file. It also covers: `Measure After` that parses and that does not parse; `Next Check`; the calibration threshold at `Y = 2`, `Y = 3` with `X/Y` just below and at 50%; and the decision-log fallback. Add spec 54 needles to `test/seoSkills.test.js`. Keep every existing needle at the same strength.

## Signs of Success

```bash
set -euo pipefail
grep -q "Forecast Accurate" templates/PROPOSAL.template.md
grep -q "growth_profile_stamp" skills/seo-direction/SKILL.md
grep -q "growth_measure_due" skills/growth-propose/SKILL.md
grep -q "growth_calibration" skills/growth-propose/SKILL.md
grep -q "Forecast Accurate" skills/growth-measure/SKILL.md
bash -n bin/install.sh && test -x bin/install.sh
npm test
```

Then run the full spec 26 script. It must print `SPEC 26 PASSED`.
