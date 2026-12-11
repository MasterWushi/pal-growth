# Spec 55: Calculated Noise Band for `growth-measure` Verdicts

```yaml
id: "55-measure-noise-band"
status: "pending"
depends_on:
  - "54-growth-state-tools"
estimated_steps: 6
target_files:
  - "src/core/measureBand.js"
  - "src/cli/proposalsCommand.js"
  - "src/mcp/growthTools.js"
  - "src/mcp/server.js"
  - "test/measureBand.test.js"
  - "test/seoSkills.test.js"
  - "skills/growth-measure/SKILL.md"
  - "MASTER_PLAN.md"
  - "AGENTS.md"
  - "README.md"
  - "specs/manifest.json"
  - "specs/55-measure-noise-band.md"
```

Read `specs/COMMON_V4.md` first.

## Why

`growth-measure` decides `win` or `loss` when the change is "beyond normal week-to-week variation" (`skills/growth-measure/SKILL.md`, Step 6 verdict list). The model estimates that variation, so two models can give two verdicts for the same data. The harness study used a fixed rule instead: a candidate had to beat the current best by a margin set just above the measured noise.

## Data limit (read before you build)

`audithelm_gsc_daily` returns **site-wide** daily rows only: `date`, `clicks`, `impressions`, `ctr`, `position`. It has no page or query dimension. Page and query numbers come only from `audithelm_search_console` windows (period totals, top 25 pages and 25 queries). So code cannot measure the noise of one page directly. This spec uses two default estimates and states the limit in the output. A per-page daily series from AuditHelm is an external request to the AuditHelm builder. The owner approved sending that request on 2026-12-11, and it is kept as a local working file. It is out of scope here. When AuditHelm ships per-page daily rows, a later spec can replace the site-wide estimate.

## Goal

Add one pure function that turns a before value, an after value, and the site daily rows into a band and a metric verdict. `growth-measure` uses the band and keeps the confounder checks.

## Required changes

1. **`src/core/measureBand.js`**: `measureBand({ before, after, beforeDays, afterDays, forecastDirection, siteDaily, options })`.
   - Scale both values to the same number of days.
   - **Site relative noise:** sum `siteDaily` clicks into full weeks (default: the 12 weeks before `Published`). Calculate the coefficient of variation `cv = sd / mean` of the weekly sums. Relative band = `k × cv × before`, default `k = 2`.
   - **Count noise floor:** `2 × sqrt(before)` (a default Poisson estimate for low counts).
   - `band = max(relative band, count floor)`.
   - **Minimum volume:** when `before` and `after` are both below `minVolume` (default 30 clicks or 3 leads for the period), return `inconclusive: low volume`.
   - When `|after − before| <= band`, return `neutral`. When the change is larger, return `win` if it goes in `forecastDirection`, else `loss`. When `forecastDirection` is `unknown`, an increase is `win` and a decrease is `loss`.
   - Return `{ verdict, band, change, cv, weeks, defaults, note }`. `note` always says that the band comes from site-wide daily data plus a count floor, not from page daily data.
   - Mark `k`, the 12 weeks, the `2 × sqrt` floor, and `minVolume` as defaults in code comments and in the skill. The skill may change them with a written reason (COMMON_V4 rule 5).
2. **MCP and CLI.** Add `growth_measure_band` to `src/mcp/growthTools.js`. It takes the numbers plus `clientId` and `published`. It reads `audithelm_gsc_daily` through the existing AuditHelm client for the weeks before `published`, then calls `measureBand`. It is read-only and needs no new credentials. CLI: `pal-growth proposals band --before N --after N --before-days N --after-days N --direction up|down|unknown --published YYYY-MM-DD [--json]`.
3. **`growth-measure` skill.** In the verdict step, call `growth_measure_band` for the `clicks` goal metric and for owner-reported `conversions` counts. Its verdict is the metric verdict. The model can change the verdict only to `inconclusive`, and only for a named confounder (core update, another edit, seasonality, `&num=100`, shared window). It cannot change `neutral` to `win` or `loss`. Write `band`, `change`, and `note` into `## Measurement`. Replace the "beyond normal week-to-week variation" prose with the tool call.
4. **Docs.** `MASTER_PLAN.md`, `README.md`, `AGENTS.md` Measurement rule.
5. **Tests.** `test/measureBand.test.js`: flat site data (count floor wins), noisy site data (relative band wins), each verdict, low volume, unequal day counts, `unknown` direction, fewer than 4 full weeks of daily rows (returns `inconclusive: not enough daily data`). Mock the AuditHelm call the same way `test/audithelm.test.js` mocks `fetch`. Add a spec 55 needle to `test/seoSkills.test.js`.

## Signs of Success

```bash
set -euo pipefail
test -f src/core/measureBand.js
grep -q "growth_measure_band" skills/growth-measure/SKILL.md
! grep -q "beyond normal week-to-week variation" skills/growth-measure/SKILL.md
bash -n bin/install.sh && test -x bin/install.sh
npm test
```

Then run the full spec 26 script. It must print `SPEC 26 PASSED`.
