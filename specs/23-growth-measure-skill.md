# Spec 23: `growth-measure` Skill

```yaml
id: "23-growth-measure-skill"
status: "pending"
depends_on:
  - "22-execute-realign"
estimated_steps: 7
target_files:
  - "skills/growth-measure/SKILL.md"
```

## Goal

Close the loop. After a change is live, compare results with the forecast, give a verdict, and only then write a learning. Fixes `specs/EVIDENCE_V3.md` A.6 and applies D (forecast vs observed, `num=100` caveat, no evidence for window length).

## Hard Constraints

1. Follow `specs/CHAIN.md` Run protocol and Guardrails. No paid calls.
2. Apply the **Analytics rule** and **Measurement rule** (pointer to the `CLAUDE.md` block). Do not invent an interface for the first-party analytics source. Write: "When the first-party analytics source is configured (see `specs/ANALYTICS_CONTRACT.md` in pal-growth), read conversions from it. Until then, report conversions as `no data`."
3. Name check: `rg -n 'growth-measure' /home/wushi/Projects/palsync/src` must find nothing. If it collides, mark the spec blocked.
4. Find how AuditHelm defines a GSC "period" (start in `specs/AUDITHELM_CONTRACT.md`, then the AuditHelm source paths it cites). Write the period rule into the skill. If you cannot confirm it, write "period length unconfirmed" and compare only stored snapshots.
5. Under 150 lines. Write only proposal files, `STRATEGY.md -> Decision Log`, `.agents/product-marketing.md -> ## Tested Learnings`, and `.palsync/growth-data/`.

## Skill content (required sections)

Frontmatter `name: growth-measure`; `description`: measures shipped proposals after publish against their forecast, gives a verdict, and writes measured learnings.

1. **Select.** Scan `proposals/*.md` for `SHIPPED_TEST`, `PUBLISHED`, and `OWNER_DONE`. For `SHIPPED_TEST` with no `Published:` date, ask the owner for the production publish date (one grouped question for all), then set `- **Status:** PUBLISHED` and `- **Published:** YYYY-MM-DD`.
2. **Due check.** Due when today ≥ `Published` (or owner-done date) + `Measure After` (default 28 days). List the proposals that are not due, with their due dates, and skip them.
3. **Collect.** For each due proposal, per its `Success Metric`:
   - GSC: target URL / cluster rows now vs `Baseline Snapshot` (same row types). If the URL is not in the stored rows, write `no data: outside AuditHelm caps`.
   - AI visibility: `audithelm_dataforseo` LLM mentions / AI citations now vs the STRATEGY snapshot. Note that citations drift.
   - Conversions: first-party analytics source if configured; owner-supplied self-reported attribution answers; else `no data`.
   - Save raw output to `.palsync/growth-data/<date>/`.
4. **Confounders.** Note a core update in the window, a site change on the same URL, seasonality, and any comparison across the late-2025 `&num=100` change.
5. **Verdict.** `win` / `neutral` / `loss` / `inconclusive`. Use `inconclusive` when data is `no data`, the change in the metric is inside normal week-to-week variation, or a confounder is present. Compare with the `Forecast` and write the difference.
6. **Write.**
   - Proposal: fill `## Measurement` (dates, windows, metric values with sources, confounders, verdict, forecast vs actual). Set `- **Status:** MEASURED`.
   - `STRATEGY.md -> Decision Log`: one dated row per proposal.
   - `## Tested Learnings`: only for `win` or `loss`, one line: change, metric, result, proposal id, date. Never for `inconclusive`.
7. **Re-check.** For `inconclusive` with a data gap that may close, set a second check at +28 days in the proposal and keep `PUBLISHED`.
8. **Reply.** Table: id, metric, baseline, now, forecast, verdict. Then the not-due list. Then calibration: how many forecasts were right. Suggest that `growth-propose` uses this to adjust Confidence.

## Steps

1. Run the Run protocol steps 1–2. Do the name check and the period check.
2. Write the skill. Match the style of the other skills.
3. Run Signs of Success. Commit `feat(spec-23): add growth-measure skill`. Do the Handoff.

## Signs of Success

```bash
set -euo pipefail
f=skills/growth-measure/SKILL.md
test -s "$f"
python3 - "$f" <<'PY'
import re, sys
t = open(sys.argv[1], encoding="utf-8").read()
m = re.match(r"^---\n(.*?)\n---\n", t, re.S)
assert m, "no frontmatter"
assert re.search(r"^name:\s*growth-measure\s*$", m.group(1), re.M), "bad name"
assert re.search(r"^description:\s*\S+", m.group(1), re.M), "no description"
assert len(t.splitlines()) <= 150, "too long"
PY
for s in SHIPPED_TEST PUBLISHED OWNER_DONE MEASURED 'Published:' 'Measure After' 'Baseline Snapshot' 'no data' audithelm_dataforseo 'num=100' inconclusive win loss neutral '## Measurement' 'Decision Log' 'Tested Learnings' 'ANALYTICS_CONTRACT.md' '.palsync/growth-data/' 'period'; do
  grep -qF "$s" "$f" || { echo "missing: $s"; exit 1; }
done
test -d /home/wushi/Projects/palsync/src || { echo "BLOCKED: palsync/src not found for name check"; exit 1; }
! rg -q 'growth-measure' /home/wushi/Projects/palsync/src || { echo "name collides with palsync"; exit 1; }
echo "SPEC 23 PASSED"
```

## Handoff

Follow `specs/CHAIN.md` Handoff. Next: `24-installer-and-rules`, file `specs/24-installer-and-rules.md`.
