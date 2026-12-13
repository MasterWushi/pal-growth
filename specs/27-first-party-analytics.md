# Spec 27: First-Party Analytics Source (Waits for Contract)

```yaml
id: "27-first-party-analytics"
status: "parked"
parked_reason: "Waits for specs/ANALYTICS_CONTRACT.md and owner configuration of the first-party analytics source."
depends_on:
  - "26-v3-verification"
estimated_steps: 6
target_files:
  - "skills/growth-measure/SKILL.md"
  - "skills/growth-propose/SKILL.md"
  - "templates/CLAUDE.growth.md"
```

## Goal

When the owner's first-party analytics source exists, `growth-measure` reads conversions from it, and `growth-propose` uses conversion data for Baseline and Impact. This spec is not in `execution_order`. The owner starts it by hand.

## Precondition (hard stop)

`specs/ANALYTICS_CONTRACT.md` must exist and record: the MCP tool or CLI names, inputs (client id, URL, date range), metrics (sessions, conversions by type, conversion source/medium, self-reported attribution answers if stored), row caps, and data latency. If the file is missing or incomplete, stop without changes and report what is missing. Do not guess an interface.

## Required changes (outline; refine against the contract)

1. **`CLAUDE.growth.md`:** the **Analytics rule** names the first-party source and its tools. Keep "never add tags" and "no third-party analytics data".
2. **`growth-measure`:** Collect step reads conversions per `Success Metric` for the before and after windows from the contract tools. Verdict rules use conversion counts when the count is large enough to compare; else `inconclusive`.
3. **`growth-propose`:** Baseline and Impact use page-level conversion rate when available; Confidence 5 needs measured conversion data.
4. Update README and `AGENTS.md` in a follow-up spec if the tool names change the documented rules.

## Signs of Success

Write this script when the contract exists. Minimum: each target file names the contract's tools; `growth-measure` no longer says conversions are always `no data`; the spec 26 script still passes.

## Handoff

None.
