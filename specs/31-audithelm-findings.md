# Spec 31: AuditHelm Findings to Proposals

```yaml
id: "31-audithelm-findings"
status: "passed"
depends_on:
  - "30-more-playbooks"
estimated_steps: 6
target_files:
  - "specs/31-audithelm-findings.md"
  - "specs/AUDITHELM_CONTRACT.md"
  - "skills/growth-propose/SKILL.md"
  - "skills/growth-measure/SKILL.md"
  - "templates/PROPOSAL.template.md"
  - "templates/CLAUDE.growth.md"
  - "AGENTS.md"
  - "MASTER_PLAN.md"
  - "specs/MASTER_PLAN.md"
  - "README.md"
  - "specs/manifest.json"
```

## Goal

Make `growth-propose` turn current AuditHelm findings into scored `DRAFT` proposals with the existing MCP tools only. `audithelm_triage` supplies active findings and failing rule results; `audithelm_requirements` supplies each rule's title, explanation, and remediation hint; the join key is `reqId`. Add a fifth `audithelm` scope (findings only). `growth-measure` records whether the finding resolved. No new API, no `palsync` change, no runtime code.

## Hard Constraints

1. Follow `specs/CHAIN.md` Run protocol and Guardrails. No paid calls; `audithelm_triage` and `audithelm_requirements` are read-only and free. Never run `bin/install.sh` in the repo root.
2. Use only the tool facts in `/tmp/pal-growth-triage-fields.md`. Do not invent fields, categories, priorities, or caps. Cite the source paths it lists.
3. Never call `audithelm_update_finding`. Writing a finding's status, assignee, or notes back to AuditHelm is an external change the owner has not approved.
4. Do not change the spec 27–30 rules, the analytics rules, or any `palsync` file. Do not add shipped files, blueprints, proposal types, or scopes beyond `audithelm`.
5. `MASTER_PLAN.md` and `specs/MASTER_PLAN.md` stay identical (`cmp`). Edit `AGENTS.md`; never replace the `CLAUDE.md` symlink.
6. Keep each `SKILL.md` at 200 lines or fewer with intact YAML frontmatter.

## Required changes

1. **`skills/growth-propose/SKILL.md`.**
   - Hard Rules: extend the no-fabrication source list with `audithelm_triage` and `audithelm_requirements`, and add **No AuditHelm writes** (`audithelm_update_finding` is forbidden; the seed writes only local proposal files).
   - Step 2: change "4 invocation scopes" to 5 and add `audithelm` — findings only, Step 3.6, no screenshots/CRO/design unless the mapped `Type` requires them.
   - Step 3: add item 6 **AuditHelm findings (`site-wide` and `audithelm` scope)** with: (a) seed calls plus raw JSON to `.palsync/growth-data/<YYYY-MM-DD>/audithelm_triage.json` and a saved requirements output, read with `jq` only; (b) filter (`information` skipped, triage already hides `Resolved`/`Dismissed`, findings with no current `results[]` row are `no current result`, `Do-Not-Chase` applies to keyword/content topics); (c) dedupe on `- **AuditHelm Finding:** <findingId>` — skip on any match except `REJECTED`, and on `REJECTED` skip unless the priority rose or the affected URLs are new, then use the Step 4 `Supersedes` rule; (d) the category-to-`Type` map, including `gsc-*`/`search-traffic-drop` -> `investigate in seo-direction`, `human` -> `Owner decision needed:` or skip with a reason, and unknown -> decide from the requirement text and state the basis; (e) atomicity: one finding is one root cause and one proposal, split per template with `(part N/M)` when impact shows several; (f) score hints: Impact 5/4/3 for `critical_blocker`/`high_impact`/`opportunity` refined by the GSC basis, Confidence 5 (measured check data), all Step 4 rules still apply, `critical_blocker` is confirmed breakage and goes first in the `site-wide` order; (g) evidence fields (`reqId`, requirement `title`, `evaluationReason`, `affectedUrls`, `remediationHint`, `checkId`, source file path and date).
   - Step 5: add `AuditHelm Finding` to the header metadata list and the findings line `AuditHelm findings: K kept, S skipped (information / no current result / duplicate / investigate)` directly after the index.
2. **`skills/growth-measure/SKILL.md`.** In Step 4 telemetry collection, add the AuditHelm finding check: for a proposal whose `- **AuditHelm Finding:**` is not `none`, call `audithelm_triage` (read-only, free), save the raw JSON, and record `AuditHelm finding: resolved` or `AuditHelm finding: still active (<status>)` in `## Measurement`. State that it is context only and not the verdict metric unless the `Success Metric` says so. Mention it in the Step 7 `## Measurement` fill list.
3. **`templates/PROPOSAL.template.md`.** Add `- **AuditHelm Finding:** <none | findingId (reqId, priority)>` to the header (after `Project Tracker ID`) and `- **AuditHelm finding:** <resolved | still active (<status>)>` to `## Measurement`.
4. **`specs/AUDITHELM_CONTRACT.md`.** In the `audithelm_triage` entry, add the `findings[]` and `results[]` subfields with source refs, the `reqId` join, active statuses/priorities, the default outcome filter (`healthy`/`not_applicable` hidden unless `all`), the 5000-row read cap and missing size guard, and the category map. Add `## audithelm_requirements` (inputs, 300-row cap, hidden `ai-referral-traffic`, output fields) and `## audithelm_update_finding` (it exists; pal-growth never uses it).
5. **Docs.** Cover the findings seed, the `audithelm` scope, the never-update rule, and the new template field in `templates/CLAUDE.growth.md`, `AGENTS.md`, both `MASTER_PLAN.md` copies, and `README.md` (installed-skill list, sprint scope list, a proposals bullet, and the "AuditHelm Findings to Proposals" flowchart near the proposals section).

## Steps

1. Run the Run protocol steps 1–2. Read the target files, `/tmp/pal-growth-triage-fields.md`, and `specs/30-more-playbooks.md`.
2. Write this spec, then apply the skill, template, contract, and doc changes.
3. Copy `MASTER_PLAN.md` to `specs/MASTER_PLAN.md`. Add the manifest entry and `execution_order` item after `30-more-playbooks`.
4. Run Signs of Success, the spec 26 sections 1–5 and 7 check without the sandbox install, the spec 28, 29, and 30 checks, and the Mermaid validation. Set `status: "passed"` only after they pass.

## Signs of Success

```bash
set -euo pipefail
test -s specs/31-audithelm-findings.md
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
for s in 'AuditHelm Finding:' '<none | findingId (reqId, priority)>' 'AuditHelm finding:' 'still active (<status>)'; do
  grep -qF "$s" templates/PROPOSAL.template.md || { echo "template missing $s"; exit 1; }
done
for s in 'AuditHelm findings: K kept, S skipped (information / no current result / duplicate / investigate)' \
         '`audithelm` — Findings only' \
         'audithelm_triage' 'audithelm_requirements' \
         'Never call `audithelm_update_finding`' \
         'No AuditHelm writes' \
         'no current result' \
         'skips the finding unless the priority rose or the affected URLs are new' \
         '(part N/M)' 'critical_blocker` = 5' 'Confidence = 5' \
         'evaluationReason' 'affectedUrls' 'remediationHint' 'checkId' \
         'investigate in seo-direction' 'Owner decision needed:'; do
  grep -qF "$s" skills/growth-propose/SKILL.md || { echo "propose missing $s"; exit 1; }
done
grep -qF 'audithelm_triage' skills/growth-measure/SKILL.md
grep -qF 'AuditHelm finding: resolved' skills/growth-measure/SKILL.md
grep -qF 'still active (<status>)' skills/growth-measure/SKILL.md
grep -qF 'not the verdict metric' skills/growth-measure/SKILL.md
for s in 'findings[]' 'results[]' '`reqId` join' 'PASSING_OUTCOMES' '5000' 'Capped at 300 rows' 'audithelm_requirements' 'audithelm_update_finding'; do
  grep -qF "$s" specs/AUDITHELM_CONTRACT.md || { echo "contract missing $s"; exit 1; }
done
for f in templates/CLAUDE.growth.md AGENTS.md MASTER_PLAN.md README.md; do
  for s in 'AuditHelm Finding' 'audithelm' 'audithelm_update_finding'; do
    grep -qF "$s" "$f" || { echo "$f missing $s"; exit 1; }
  done
done
grep -qF 'AuditHelm Findings to Proposals' README.md
grep -qF 'site-wide` and `audithelm' templates/CLAUDE.growth.md
python3 - <<'PY'
import json
m = json.load(open("specs/manifest.json"))
ids = [s["id"] for s in m["specs"]]
assert "31-audithelm-findings" in ids, "spec 31 missing"
assert "31-audithelm-findings" in m["execution_order"], "execution_order"
assert m["execution_order"].index("31-audithelm-findings") == m["execution_order"].index("30-more-playbooks") + 1, "order"
by_id = {s["id"]: s["status"] for s in m["specs"]}
assert by_id["27-first-party-analytics"] == "pending", "27 must stay pending"
for i in ["28-proposal-safety", "29-learning-loop", "30-more-playbooks", "31-audithelm-findings"]:
    assert by_id[i] == "passed", i + " not passed"
PY
command -v npx >/dev/null && { mkdir -p /tmp/mmd31 && npx -y @mermaid-js/mermaid-cli -i README.md -o /tmp/mmd31/out.md; }
echo "SPEC 31 PASSED"
```

## Handoff

None. This spec follows the v3 chain. Spec 27 stays pending for `specs/ANALYTICS_CONTRACT.md`.
