# Spec 29: Learning Loop

```yaml
id: "29-learning-loop"
status: "passed"
depends_on:
  - "28-proposal-safety"
estimated_steps: 7
target_files:
  - "skills/growth-measure/SKILL.md"
  - "skills/growth-propose/SKILL.md"
  - "skills/seo-direction/SKILL.md"
  - "skills/growth-execute/SKILL.md"
  - "skills/growth-init/SKILL.md"
  - "templates/STRATEGY.template.md"
  - "templates/PROPOSAL.template.md"
  - "templates/CLAUDE.growth.md"
  - "AGENTS.md"
  - "MASTER_PLAN.md"
  - "specs/MASTER_PLAN.md"
  - "README.md"
  - "specs/manifest.json"
```

## Goal

Close 4 gaps: feed measured results back into scoring (Calibration rows and `Learning applied`), requalify the strategy after a business-profile change (`Profile confirmedAt`), add a read-only due reminder at the end of `growth-propose`, `seo-direction`, and `growth-init` Step 6, and reject a stale AI visibility snapshot in `growth-measure`.

## Hard Constraints

1. Follow `specs/CHAIN.md` Run protocol and Guardrails. No paid calls. Never run `bin/install.sh` in the repo root.
2. Do not touch spec 27 or the analytics rules. Do not change the spec-28 rules.
3. `MASTER_PLAN.md` and `specs/MASTER_PLAN.md` stay identical (`cmp`). Edit `AGENTS.md`; never replace the `CLAUDE.md` symlink.
4. Keep each `SKILL.md` under 200 lines with intact YAML frontmatter.
5. No new shipped files.

## Required changes

1. **Learning loop (`growth-measure` -> `growth-propose`).**
   - `growth-measure` Step 8 appends one `Calibration` row per `Type` measured so far to `STRATEGY.md -> ## 7. Decision Log`: `Date | Calibration | <Type>: X/Y forecasts accurate | -`. `X/Y` counts every measured proposal of that `Type`.
   - `growth-propose` Step 1 reads `.agents/product-marketing.md -> ## Tested Learnings` and the latest `Calibration` row per `Type`. In Step 4 scoring:
     - (a) When the latest calibration for the proposal `Type` shows `Y >= 3` and `X/Y < 50%`, lower `Confidence` by 1 (minimum 1) and write `Calibration: <Type> X/Y, Confidence -1` in the `Score` line.
     - (b) When `## Tested Learnings` records a `loss` for the same kind of change on the same page type, do not propose it again without new evidence (`Supersedes` evidence rule) and cite the learning.
     - (c) When a learning applies, add `Learning applied: <learning line, proposal id>` to `## Problem & Evidence`.
   - `templates/PROPOSAL.template.md` adds an optional `Learning applied` line under `## Problem & Evidence`.
2. **Strategy staleness after a profile change.**
   - `templates/STRATEGY.template.md` adds `Profile confirmedAt: YYYY-MM-DD` to the header; `seo-direction` writes it from `.palsync/growth-profile.json` `confirmedAt`.
   - `seo-direction` re-scores the 4-part Business Relevance for ALL clusters, including `do-not-chase` rows, when the profile `confirmedAt` is newer than the stamp (or the stamp is missing). Rescoring is free: never make paid calls for `do-not-chase` rows. Move rows across the 60/100 line in both directions. When `businessType` changed, use the new `PLAYBOOKS.md` section. Log each moved row in `Decision Log`.
   - `growth-propose` Step 1 and `growth-execute` Step 0 hard-stop when the stamp is missing or differs from the profile `confirmedAt`, and tell the owner to run `seo-direction` first.
3. **Due reminder.** `growth-propose`, `seo-direction`, and `growth-init` Step 6 list proposals due for measurement. A proposal is due when it is `PUBLISHED` or `OWNER_DONE` and `today >= Published: + Measure After`, or when its `## Measurement` has `Next Check:` on or before today. Format: `N proposals due for measurement: <ids>. Run /growth-measure.` It is read-only and never measures.
4. **AI visibility snapshot date.** In `growth-measure` Step 4, the `audithelm_dataforseo` AI snapshot date must be on or after `Published:`. If not, record `no data: AI snapshot <date> predates publish`, assign `inconclusive`, set `Next Check:` to the expected next monthly snapshot (snapshot date + ~30 days, an assumption), and keep the status per the existing re-check rule.
5. **README.** Update prose and the Mermaid diagrams for the measure flow (`Calibration` row, AI snapshot check), the overview/sprint loop (learning feedback arrow from measure to propose, due reminder), and the profile-change requalify. Quote labels with `( ) < > : /` characters.
6. **Spec 26.** No new token is required there; the spec-29 check asserts the new tokens.

## Steps

1. Run the Run protocol steps 1–2. Read the target files and `specs/28-proposal-safety.md`.
2. Write the spec, then apply the changes to the skills, templates, rules, MASTER_PLAN, and README.
3. Copy `MASTER_PLAN.md` to `specs/MASTER_PLAN.md`. Add the manifest entry and `execution_order` item.
4. Run Signs of Success, the spec 26 sections 1–5 and 7 check, and the spec 28 check. Do the Handoff.

## Signs of Success

```bash
set -euo pipefail
test -s specs/29-learning-loop.md
bash -n bin/install.sh && test -x bin/install.sh
cmp -s MASTER_PLAN.md specs/MASTER_PLAN.md || { echo "MASTER_PLAN copies differ"; exit 1; }
test -L CLAUDE.md || { echo "CLAUDE.md symlink broken"; exit 1; }
for s in seo-direction growth-propose growth-execute growth-init growth-measure; do
  python3 - "skills/$s/SKILL.md" "$s" <<'PY'
import re, sys
p, n = sys.argv[1], sys.argv[2]
t = open(p, encoding="utf-8").read()
m = re.match(r"^---\n(.*?)\n---\n", t, re.S)
assert m and re.search(rf"^name:\s*{re.escape(n)}\s*$", m.group(1), re.M), p
assert re.search(r"^description:\s*\S+", m.group(1), re.M), p
assert len(t.splitlines()) <= 200, p + " too long"
PY
done
for f in skills/growth-propose/SKILL.md skills/seo-direction/SKILL.md skills/growth-init/SKILL.md templates/CLAUDE.growth.md AGENTS.md MASTER_PLAN.md README.md; do
  grep -qF 'due for measurement' "$f" || { echo "$f missing due reminder"; exit 1; }
done
for f in skills/growth-measure/SKILL.md skills/growth-propose/SKILL.md AGENTS.md MASTER_PLAN.md README.md; do
  grep -qF 'Calibration' "$f" || { echo "$f missing Calibration"; exit 1; }
done
for f in templates/STRATEGY.template.md skills/seo-direction/SKILL.md skills/growth-propose/SKILL.md skills/growth-execute/SKILL.md AGENTS.md MASTER_PLAN.md README.md; do
  grep -qF 'Profile confirmedAt' "$f" || { echo "$f missing Profile confirmedAt"; exit 1; }
done
for f in templates/PROPOSAL.template.md skills/growth-propose/SKILL.md AGENTS.md MASTER_PLAN.md README.md; do
  grep -qF 'Learning applied' "$f" || { echo "$f missing Learning applied"; exit 1; }
done
grep -qF 'Never make paid calls for `do-not-chase` rows' skills/seo-direction/SKILL.md
grep -qF 'predates publish' skills/growth-measure/SKILL.md
grep -qF 'X/Y forecasts accurate' skills/growth-measure/SKILL.md
grep -qF 'Confidence -1' skills/growth-propose/SKILL.md
grep -qF 'Next Check:' skills/growth-propose/SKILL.md
grep -qF 'Next Check:' skills/seo-direction/SKILL.md
grep -qF 'Next Check:' skills/growth-init/SKILL.md
grep -qF 'Learning applied' templates/PROPOSAL.template.md
python3 - <<'PY'
import json
m = json.load(open("specs/manifest.json"))
ids = [s["id"] for s in m["specs"]]
assert "29-learning-loop" in ids, "spec 29 missing"
assert m["execution_order"][-1] == "29-learning-loop", "execution_order"
by_id = {s["id"]: s["status"] for s in m["specs"]}
assert by_id["27-first-party-analytics"] == "pending", "27 must stay pending"
assert by_id["28-proposal-safety"] == "passed", "28 not passed"
assert by_id["29-learning-loop"] == "passed", "29 not passed"
PY
command -v rg >/dev/null && { rg -q 'predates publish' skills/growth-measure/SKILL.md; }
echo "SPEC 29 PASSED"
```

## Handoff

None. This spec follows the v3 chain. Spec 27 stays pending for `specs/ANALYTICS_CONTRACT.md`.
