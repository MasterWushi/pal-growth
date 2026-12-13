---
name: growth-measure
description: Measures shipped proposals after production publish against their forecast, accounts for confounders and AuditHelm caps, assigns a verdict, and writes measured learnings only from confirmed wins or losses.
---

# `growth-measure` — Post-Publish Measurement & Learning Loop

Compare live production results against each shipped proposal's `Forecast` and `Baseline` after publish, assign an evidence-based verdict, and record learnings only from measured outcomes.

## Hard Rules

- **Write boundaries:** Write **only** `proposals/NNN-<slug>.md` (`- **Status:**`, `- **Published:**`, `- **IndexNow:**`, `- **Forecast Accurate:**`, `## Measurement`), new revert proposal files `proposals/NNN-revert-<slug>.md` on a `loss`, `proposals/README.md`, `STRATEGY.md -> ## 7. Decision Log`, the `STRATEGY.md -> ## North Star` baseline table, `.agents/product-marketing.md -> ## Tested Learnings`, and raw telemetry under `.palsync/growth-data/<YYYY-MM-DD>/`. Never edit site code (`pages/`, `fragments/`, `styles/`, `workflows/`, `scripts/`, `pal.json`, `sitemap.xml`).
- **Production check (read-only):** Before a proposal's measurement clock starts, compare the live production `title`, meta description, canonical, and `H1` with `.palsync/growth-runs/NNN-protected.json`. Fetch with a web fetch tool or `curl -sL`. Never run `pal_push` or any `palsync` sync command for this check.
- **Analytics & measurement rules:** Follow the `pal-growth` block in `CLAUDE.md` (Analytics rule, profile file) and the rules in this skill. Never add tracking tags or read third-party analytics (for example GA4). Never call paid keyword tools (`audithelm_keyword_metrics`, `audithelm_keyword_ideas`).
- **First-party conversions:** When the first-party analytics source is configured and the owner has recorded its analytics contract (`growth-init` Analytics rule), read conversions from it. Until then, conversions are the search leads the owner reports (Step 4); never estimate them.
- **AuditHelm GSC period rule:** AuditHelm stores each `latest` GSC aggregate over a **28-day period** (`WINDOW_DAYS = 28`) ending **3 days** before the sync date (`DATA_LAG_DAYS = 3`, returned as `period.start`..`period.end`, capped at 25 queries, 25 pages, and 100 query/page pairs). Verify `period.start` is on or after `Published:` (or compare stored snapshots with non-overlapping periods).
- **Safe CLI rule:** Never run `palsync` sync/server CLI subcommands (`push`, `pull`, `status`, `validate`, `test`, or `pkill`/`kill` on `palsync`) from bash. Save raw AuditHelm output to `.palsync/growth-data/<YYYY-MM-DD>/<tool>.json` and read summaries only.

---

## Step 1: Select Shipped Proposals

1. Read `.palsync/growth-profile.json` (and matching `PLAYBOOKS.md` KPI context if needed).
2. Scan `proposals/*.md` and read the `- **Status:**` header value (strip backticks and any legacy `Status:` prefix or trailing `*( ... )*` note). Select proposals whose status is `SHIPPED_TEST`, `PUBLISHED`, or `OWNER_DONE`. Ignore `REJECTED` (terminal).
3. For all `SHIPPED_TEST` proposals missing a `Published:` date, ask the owner **one grouped question** for their production publish dates (`YYYY-MM-DD`). Before you write `- **Status:** PUBLISHED` for an answered proposal, run the Step 2 Production Check. On `match`, update the header to `- **Status:** PUBLISHED` and `- **Published:** YYYY-MM-DD`; on `mismatch`, keep `- **Status:** SHIPPED_TEST` and leave `Published:` blank (and skip any still un-published on test only). In the same question, ask for the finish date of each `OWNER_DONE` proposal missing `Published:` and write it to `- **Published:** YYYY-MM-DD`. `growth-measure` never sets `OWNER_DONE` itself; the owner is its only writer, and this skill only asks for the finish date.
   - **IndexNow offer:** When a proposal becomes `PUBLISHED` here and `Published:` is 7 days old or less, offer the submit for its changed production URLs only: `pal-growth seo indexnow --urls <url,url>` (external write; run only after the owner approves; never a test-instance URL). For older dates, skip it, because the engines have crawled by then. Write the result as `- **IndexNow:** YYYY-MM-DD HTTP <status> <message>`, or `skipped: <reason>`.
4. In the same question, ask the owner **once per run** for search-lead counts for the exact GSC period dates (`periodStart`..`periodEnd` from the latest `audithelm_triage` -> `searchConsole`) and, when it is missing, for the pre-publish baseline period. Search leads are leads whose "How did you hear about us?" answer is a search source (Google, search, AI assistant). Use one count per period for every `conversions` goal metric this run. When the owner gives no count, record `no data: conversions (owner did not report search leads)`; never estimate. If the lead dates do not match the click period, the conversion result is `inconclusive`.

## Step 2: Production Check (Read-Only)

Run this for every on-site proposal (never `off-site` or `tracker-task`) that is about to move from `SHIPPED_TEST` to `PUBLISHED`, and for every `PUBLISHED` proposal whose `## Measurement` has no `Production Check:` line.

1. Fetch each live production URL read-only with a web fetch tool or `curl -sL`. Never run `pal_push`, `palsync push`, or any sync command; this check must not change production.
2. Extract the rendered `title`, meta description, canonical URL, and `H1`.
3. Compare them with `.palsync/growth-runs/NNN-protected.json`.
4. Record one line in `## Measurement`: `Production Check: match`, `Production Check: mismatch (<fields>)`, or `Production Check: not checked (<exact error>)`.
5. On `mismatch`, keep `- **Status:** SHIPPED_TEST` (move an already-`PUBLISHED` proposal back), do not write `Published:`, tell the owner which fields differ, and do not start the measurement clock.
6. On `not checked`, write the exact error next to `not checked`, state the gap, and continue with the owner-supplied publish date.

## Step 3: Due Check

1. For each `PUBLISHED` or `OWNER_DONE` proposal, compute its due date as `Published:` (for `off-site` and `tracker-task`, the date finished) + `Measure After` (default **28 days**, owner-adjustable assumption).
2. A proposal is **due** when `today >= due date`. The `growth_measure_due` tool (CLI fallback: `pal-growth proposals due`) is the authority for this check: a proposal with a valid `Next Check:` in its `## Measurement` section is due only on/after that date, even when `Published:` + `Measure After` has already passed — after an inconclusive re-check, never repeat a measurement before its `Next Check:`.
3. List all not-due proposals with their due dates (or their `Next Check:` when one is set) and skip them. If none are due, regenerate `proposals/README.md` when Step 1 or 2 changed a status (Step 7 item 6), report the not-due schedule, and stop.

## Step 4: Collect Telemetry (No Paid Calls)

Save every raw AuditHelm JSON response to `.palsync/growth-data/<YYYY-MM-DD>/<tool>.json` and inspect only the needed rows:

- **Goal metric (verdict basis):** Judge the verdict on the proposal's `- **Goal Metric:**`. For `clicks`, compare GSC clicks before vs after for the target page and queries. For a cannibalization fix (two URLs in `Target URL / Slug`), judge on the combined clicks of both URLs for the shared query, and report the winner page clicks separately. For `conversions`, compare owner-reported search leads before vs after. A leading signal can support the finding but never decides the verdict. Proposals in the old format without `Goal Metric` use the old `Success Metric` rules. `Goal Metric: none` always gets `inconclusive: no goal metric`; it writes no Calibration row and no Tested Learning.
- **GSC (`Goal Metric` is `clicks`, or `Success Metric` uses impressions, CTR, or position):** Call `audithelm_striking_distance` with `{"minImpressions":0,"minPos":0,"maxPos":100}`. Compare target URL / cluster rows in the current 28-day period against `## Verification Receipt -> Baseline Snapshot` (or header `Baseline`, matching row types: page rows vs query/page pairs). Verify `period.start >= Published:`. If the target URL is absent from the stored top 25 pages / 100 pairs, record `no data: outside AuditHelm caps`. For the North Star site total, read `audithelm_triage` -> `searchConsole.clicks`; never sum these capped rows.
- **AI visibility (`Success Metric` uses AI mentions or citations):** Call `audithelm_ai_visibility` (stored runs only, no paid calls) and compare the current panel (`run.panel.results[]` per engine, held to the same `panelVersion` as the baseline) against `STRATEGY.md -> ## 8. Off-Site & AI Visibility`; keep the `audithelm_dataforseo` LLM mentions / tracked AI Overview citations as context only. The AI snapshot date is the panel `runAt` date (compare within one panel version; an engine that reads `no data` is skipped, never a pass or a fail). The AI snapshot rule stays: the panel `runAt` date must be on or after `Published:`. If it is not, record `no data: AI snapshot <date> predates publish`, assign the verdict `inconclusive`, and set `Next Check:` to the expected next monthly snapshot (`runAt` date + ~30 days, an assumption); keep the status per the Step 7 re-check rule. Always note that **AI citations drift; compare over time**.
- **AuditHelm finding (`- **AuditHelm Finding:**` is not `none`):** Call `audithelm_triage` (read-only, free) and save the raw JSON to `.palsync/growth-data/<YYYY-MM-DD>/audithelm_triage.json`. If no active `findings[]` row has the proposal's `findingId`, record `AuditHelm finding: resolved` in `## Measurement`; otherwise record `AuditHelm finding: still active (<status>)`. This is context only, not the verdict metric, unless the `Success Metric` says so.
- **Conversions / search leads (`Goal Metric` is `conversions`, or `Success Metric` uses demos, trials, signups, quotes, or revenue):** Use the owner-reported search-lead counts for the click period dates from Step 1 (asked once per run). Compare search leads before vs after publish. Include the self-reported attribution answers (`"How did you hear about us?"`) that back the count and state the attribution gap when missing. When the owner gives no count, record `no data: conversions (owner did not report search leads)`; never estimate. If the lead dates do not match the click period, the conversion result is `inconclusive`. Conversions are a site-wide count: when two or more proposals with `Goal Metric: conversions` were published in the same measurement window, or another material site change happened in it, mark each one's conversion verdict `inconclusive: shared window (<ids>)`, listing every proposal id in the window and naming any non-proposal change. Never credit one proposal with the whole change. When the first-party analytics source is configured, it replaces the owner count.

## Step 5: Check Confounders

Before judging any metric shift, check and record:
1. Known Google core updates or algorithm shifts during the measurement window.
2. Other site or template edits touching the same URL or shared fragment in the window.
3. Clear seasonal swings for the business/market.
4. Any baseline comparison spanning the late-2025 `&num=100` change (mark cross-boundary GSC comparisons invalid).

## Step 6: Assign Verdict & Compare Forecast

Compare observed change against `Forecast` on the proposal `Goal Metric` through the calculated noise band — never by eye:

1. Call `growth_measure_band` (CLI fallback: `pal-growth proposals band --before <n> --after <n> --before-days <n> --after-days <n> --direction <up|down|unknown> --published <YYYY-MM-DD> --json`) for the `clicks` goal metric (GSC target values) and, with `--min-volume 3` (MCP `minVolume: 3`), for owner-reported `conversions` counts (search leads). Pass `published` as the proposal `Published:` date, `beforeDays`/`afterDays` as the two period lengths in days, and `forecastDirection` (`up`/`down`) from the sign of `Forecast` (`unknown` when `Forecast: unknown`). The band also accepts validated overrides (`k`, `weeks`, `minWeeks`, `minVolume` / `--k`, `--weeks`, `--min-weeks`, `--min-volume`); use one only with a written reason recorded in `## Measurement`. Both calls use the same site-wide daily rows, so one call per metric is enough.
   - **Legacy proposals (only `Success Metric`, no `Goal Metric`):** Keep the old verdict path. A legacy `Success Metric` on clicks uses this band on the named values; a legacy `Success Metric` on impressions, CTR, position, or AI mentions/citations is judged by the old rules (compare the named values and `Leads to:` sentence as before, call no band, and write no `Band:`/`Change:`/`Note:` lines). Owner-reported demos/trials/signups/quotes/revenue in a legacy `Success Metric` use the band with `--min-volume 3`. Never upgrade a legacy proposal to `Goal Metric` rules by guessing.
2. The tool's `verdict` is the metric verdict: `win`, `neutral`, `loss`, `inconclusive: low volume`, or `inconclusive: not enough daily data`. `band = max(k × cv × before, 2 × sqrt(before))` scales `after` to `beforeDays`; `k = 2`, 12 weeks, the `2 × sqrt` count floor, and `minVolume` (default 30 clicks, 3 leads) are defaults the skill may change only with a written reason recorded in `## Measurement` (they are heuristics, not Google rules). AuditHelm daily rows are site-wide only, so the band carries a `note` stating that limit; never claim it measures one page's own variation.
3. The model may change the tool verdict only to `inconclusive`, and only for a named confounder from Step 5 (core update, another edit, seasonality, `&num=100`, shared window): write `inconclusive: <confounder>` and name it. It cannot change `neutral` to `win` or `loss`, and it cannot upgrade or downgrade `win`/`loss` by eye.
4. `inconclusive` also applies when the required metric is `no data` (outside AuditHelm caps or an unconfigured conversion source) and when the tool returns `inconclusive: low volume` or `inconclusive: not enough daily data`.
5. **AuditHelm tool error:** If `growth_measure_band` (or the daily-rows read it depends on) returns a tool error, record a data gap: write `no data: AuditHelm daily read failed (<exact error code and message>)` in `## Measurement`, assign verdict `inconclusive`, omit the `Band:`/`Change:`/`Note:` lines (no band was calculated), and apply the Step 7 re-check rule (`Next Check:` +28 days, keep `- **Status:** PUBLISHED` or `OWNER_DONE`, write `- **Forecast Accurate:** n/a`). Never guess a verdict or reuse an older band.

For `Goal Metric: none`, assign `inconclusive: no goal metric` (no band call). A leading-signal drop alone never triggers a `loss` or a revert.

Write `band`, `change`, and `note` from the tool result into `## Measurement`, and write the exact difference between `Forecast` and actual observed outcome (e.g., `Forecast: +10–20% clicks; Actual: +28% clicks` or `Forecast: +2–4 demos/mo; Actual: no data`).

## Step 7: Write Results & Conditional Re-check

1. **Update `proposals/NNN-<slug>.md`:**
   - Fill `## Measurement` with: measurement date, baseline period vs post-publish period (`period.start`..`period.end`), observed metric values with exact sources, `AuditHelm finding:` (when the proposal names one), confounders checked, `Forecast` vs actual comparison, `Verdict` (`win` / `neutral` / `loss` / `inconclusive`), and — from the Step 6 `growth_measure_band` result — `Band:`, `Change:`, and `Note:` (the band's site-wide-data limit note; skip these three lines only for `Goal Metric: none` or a `no data` metric with no band call).
   - **Every** transition to `- **Status:** MEASURED` writes `- **Forecast Accurate:**` in the same edit: `yes` when the measured result matches the `Forecast` direction/range, `no` when it does not, `n/a` for `Forecast: unknown`, `Goal Metric: none`, and an inconclusive verdict that ends measurement (no re-check). Never guess this label; the `growth_calibration` tool recalculates X/Y from it.
   - **Re-check rule:** If verdict is `inconclusive` because of a data gap that may close (for example waiting for a clean post-publish 28-day GSC period or upcoming first-party conversion data), schedule a second check at `+28 days` in `## Measurement` (`Next Check: YYYY-MM-DD`), keep `- **Status:** PUBLISHED` (or `OWNER_DONE`), and write `- **Forecast Accurate:** n/a` in the same edit so the label exists before the final measurement. When the re-check later sets MEASURED, overwrite the label with `yes`/`no` if the result is then clear, otherwise keep `n/a`.
2. **Update `STRATEGY.md -> ## North Star`:** Append one row per measured run: period, GSC clicks, search leads, conversion rate (`search leads ÷ GSC clicks`), source, date.
3. **Update `STRATEGY.md -> ## 7. Decision Log`:** Append one dated row per measured or re-queued proposal (`Date | Proposal ID | Summary & Verdict | Status`).
4. **Update `.agents/product-marketing.md -> ## Tested Learnings`:**
   - Append **only** when verdict is `win` or `loss`: one concise line containing the change made, metric, measured result, proposal ID, and date.
   - **Never** write `inconclusive` or `neutral` without a clear result into `## Tested Learnings`. Never write a `Goal Metric: none` proposal.
5. **Revert proposal on `loss`:** Write `proposals/NNN-revert-<slug>.md` (next ID above the highest in `proposals/*.md` and the `Decision Log`, `- **Status:** DRAFT`, `- **Reverts:** <id>`) as described in `.agents/growth-templates/PROPOSAL.template.md` -> `Revert Proposal Writing`. Read it only on a `loss`. Never restore the files yourself.
6. **Index (`proposals/README.md`):** After any proposal status change (including Step 1/2 updates) or new revert proposal, regenerate `proposals/README.md` with top line `Generated by pal-growth. Do not edit by hand.` and columns `ID | Title | Status | Type | Goal Metric | Score | Depends on | Link`.
7. **Checklist cycles:** In `.palsync/growth-checklist.md`, set an `M*` (monthly) or `Q*` (quarterly) item to `done` only when this run has evidence for its playbook "Done when" test. Write the evidence and the date. Rollover resets only an expired `done` cycle row back to `open` when its month or 90-day period is over; keep every `N/A` row (for example a `growth` tier row such as Q6 that `growth-init` set to `N/A` with Evidence `optional (growth tier)`) and its Evidence exactly as they are — never reopen an `N/A` row at rollover. Owner-only items (for example the M7 sign-off) stay `open` until the owner confirms. A row whose ID is in `## Retired items` of `.agents/growth-templates/CHECKLIST.template.md` is set to `N/A` with Evidence `retired, see <ID>`; its replacement ID (`Replaced by`, or nothing when `-`) is ticked only when its own Done-when evidence and stage ownership are met.

## Step 8: Reply & Forecast Calibration

Present the summary in this order:
1. **Measured table:** `Proposal ID | Success Metric | Baseline | Now | Forecast | Verdict` (with data-gap or confounder notes).
2. **Not-due list:** skipped proposals with their due dates (plus any `inconclusive` re-checks scheduled at +28 days).
3. **Calibration:** After writing the `Forecast Accurate` labels in Step 7, call the read-only `growth_calibration` tool (CLI fallback: `pal-growth proposals calibration --json`) for the per-`Type` `X/Y` forecasts accurate. Never count labels or rows by hand. Suggest that `growth-propose` uses the tool's `adjust` value to adjust `Confidence` on future proposals of that `Type`.
4. **Calibration rows:** Append one `Calibration` row per proposal `Type` measured so far to `STRATEGY.md -> ## 7. Decision Log`, in this exact form: `Date | Calibration | <Type>: X/Y forecasts accurate | -`, taking `X/Y` from the `growth_calibration` result above (it counts every measured proposal of that `Type`, not only this run, and skips `n/a` labels). Skip proposals with `Goal Metric: none`. These rows stay as human-readable history; `growth-propose` reads the counts and `adjust` from the tool.
