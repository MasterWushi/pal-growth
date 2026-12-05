# Spec 15: v2 End-to-End Verification

```yaml
id: "15-v2-verification"
status: "pending"
depends_on:
  - "14-readme-v2"
estimated_steps: 6
target_files:
  - "specs/manifest.json"
```

## Goal

Prove that the v2 changes hold together, then end the chain. This spec fixes small gaps it finds (one-line consistency fixes in already-changed files). For a larger gap, it marks itself blocked and names the spec that must be re-run.

---

## Hard Constraints

1. Never run `bin/install.sh` in this repo root.
2. Never write to MLC or any other target workspace.
3. No handoff. This is the last spec.
4. Exception to `specs/CHAIN.md` Run protocol step 3: you may make one-line consistency fixes in any file that specs 04–14 changed. List each fix in the commit body.

---

## Steps

1. Follow `specs/CHAIN.md` Run protocol steps 1–2. Confirm specs 04–14 are `passed` in the manifest and in each spec YAML.
2. Run the spec 03 verification script (it now covers 10 files and 4 skills).
3. Run the cross-file consistency script below.
4. Fix only small gaps (constraint in Goal). Rerun until both pass, within `retry_limit`.
5. Set this spec `passed`, commit `feat(spec-15): verify v2 chain`.
6. Final reply to the owner, in this order:
   - Result (pass/blocked) and commit SHAs for specs 04–15 (`git log --oneline` since `4ea01ee`).
   - What changed for a workspace user (5 lines max).
   - How to update MLC: run the installer from the workspace root, restart the session, then run `/growth-propose` again or ask the agent to split proposals 001–003 under the new rule. Do not do it yourself.

---

## Signs of Success

```bash
set -euo pipefail
# 1. Spec 03 suite
awk '/^## Signs of Success/{f=1} f&&/^```bash/{c=1;next} c&&/^```/{exit} c' specs/03-installer-readme-and-verification.md > /tmp/pal-growth-spec03.sh
bash /tmp/pal-growth-spec03.sh | tail -n 3

# 2. Consistency
SHIP="README.md skills templates MASTER_PLAN.md AGENTS.md"
! rg -n 'queryPages|getCrawlPages' $SHIP || { echo "stale tool names"; exit 1; }
! rg -n 'no on-demand `keyword_difficulty`|NOT\*\* provide on-demand `keyword_difficulty`' $SHIP || { echo "stale KD rule"; exit 1; }
! rg -n 'Status: Status:|one atomic issue, page, or template|assume no GA4' -i $SHIP || { echo "stale rule text"; exit 1; }
! rg -n '\b(ab-testing)\b' skills templates | grep -viE 'never|do not|forbid' || { echo "ab-testing referenced"; exit 1; }
cmp -s MASTER_PLAN.md specs/MASTER_PLAN.md
for s in seo-direction growth-propose growth-execute growth-init; do
  head -5 "skills/$s/SKILL.md" | grep -qE "^name: $s\$" || { echo "frontmatter $s"; exit 1; }
  grep -qF "$s" README.md || { echo "README lacks $s"; exit 1; }
done
grep -qF 'exactly 10 files' AGENTS.md

# 3. Manifest
python3 - <<'PY'
import json
m = json.load(open("specs/manifest.json"))
ids = [s["id"] for s in m["specs"]]
assert m["execution_order"] == ids, "execution_order mismatch"
bad = [s["id"] for s in m["specs"] if s["id"] != "15-v2-verification" and s["status"] != "passed"]
assert not bad, f"not passed: {bad}"
PY
echo "SPEC 15 PASSED"
```

## Handoff

None. End of chain. Reply to the owner as in step 6.
