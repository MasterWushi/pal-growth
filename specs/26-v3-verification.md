# Spec 26: v3 Verification

```yaml
id: "26-v3-verification"
status: "passed"
depends_on:
  - "25-readme-v3"
estimated_steps: 5
target_files:
  - "specs/26-v3-verification.md"
  - "specs/manifest.json"
```

## Goal

Prove the v3 file set installs, the rules agree across files, and no v2 text that v3 replaced is left. This spec replaces the spec 03 and spec 15 checks for v3.

## Hard Constraints

1. Follow `specs/archive/CHAIN.md` Run protocol and Guardrails. The sandbox install needs network access and `npx`.
2. Fix nothing outside this spec's `target_files`. If a check fails because of a shipped file, mark this spec blocked and name the spec that owns the file.
3. This is the last spec in `execution_order`. After the pass commit, do not start a new thread. Reply with the commit SHA and a summary, and say that spec 27 waits for `specs/ANALYTICS_CONTRACT.md`.

## Signs of Success

```bash
set -euo pipefail
REPO_ROOT="$(pwd)"
SKILLS="seo-direction growth-propose growth-execute growth-init growth-measure growth-export growth-report"
TMPLS="CLAUDE.growth.md STRATEGY.template.md PROPOSAL.template.md BLUEPRINTS.md PLAYBOOKS.md CHECKLIST.template.md WORKSHEETS.template.md"

# 1. Shipped deliverables
test -s README.md && test -x bin/install.sh && bash -n bin/install.sh
test -s package.json && test -s bin/pal-growth.js && test -s bin/pal-growth-mcp.js
for s in $SKILLS; do test -s "skills/$s/SKILL.md" || { echo "missing skill $s"; exit 1; }; done
for t in $TMPLS; do test -s "templates/$t" || { echo "missing template $t"; exit 1; }; done
[ "$(ls templates | wc -l)" -eq 7 ] && [ "$(ls skills | wc -l)" -eq 14 ] || { echo "unexpected shipped files"; exit 1; }
npm test

# The MCP server answers initialize + tools/list
PAL_GROWTH_WORKSPACE="$REPO_ROOT" node - <<'JS'
const { Client } = require("@modelcontextprotocol/sdk/client/index.js");
const { StdioClientTransport } = require("@modelcontextprotocol/sdk/client/stdio.js");
(async () => {
  const transport = new StdioClientTransport({ command: process.execPath, args: ["bin/pal-growth-mcp.js"] });
  const client = new Client({ name: "pal-growth-verify", version: "1" });
  await client.connect(transport);
  const names = (await client.listTools()).tools.map(t => t.name);
  if (!names.includes("pal_seo_check") || !names.includes("pal_seo_audit")) {
    console.error("tools/list missing SEO tools: " + names.join(", "));
    process.exit(1);
  }
  await client.close();
})().catch(err => { console.error(err); process.exit(1); });
JS

# 2. Frontmatter and size
for s in $SKILLS; do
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

# 3. Cross-file consistency (each item is also required by the spec that owns the file)
for b in landing-service comparison guide-aeo alternatives integration use-case pricing; do
  for f in templates/BLUEPRINTS.md templates/PROPOSAL.template.md skills/growth-propose/SKILL.md; do
    grep -qF "$b" "$f" || { echo "$f missing blueprint $b"; exit 1; }
  done
done
for b in alternatives integration use-case pricing; do
  for f in skills/growth-propose/SKILL.md skills/growth-execute/SKILL.md; do grep -qF "$b" "$f" || { echo "$f missing blueprint $b"; exit 1; }; done
done
for ty in template-update tier1-page-optimize tier2-page-refresh new-page tech-seo cro-update off-site tracker-task; do
  for f in templates/PROPOSAL.template.md skills/growth-propose/SKILL.md; do grep -qF "$ty" "$f" || { echo "$f missing type $ty"; exit 1; }; done
done
for st in DRAFT APPROVED REJECTED SHIPPED_TEST PUBLISHED OWNER_DONE MEASURED; do grep -qF "$st" templates/PROPOSAL.template.md || { echo "template missing status $st"; exit 1; }; done
for st in SHIPPED_TEST PUBLISHED OWNER_DONE MEASURED; do grep -qF "$st" skills/growth-measure/SKILL.md || { echo "growth-measure missing $st"; exit 1; }; done
for st in REJECTED PUBLISHED OWNER_DONE MEASURED; do grep -qF "$st" skills/growth-execute/SKILL.md || { echo "growth-execute missing $st"; exit 1; }; done
grep -qF MEASURED PURPOSE.md || { echo "PURPOSE.md lacks lifecycle"; exit 1; }
for f in skills/growth-execute/SKILL.md skills/growth-init/SKILL.md templates/CLAUDE.growth.md PURPOSE.md README.md; do
  grep -qF 'growth-profile.json' "$f" || { echo "$f lacks profile file"; exit 1; }
done
for f in templates/CLAUDE.growth.md AGENTS.md PURPOSE.md; do grep -qiE 'never add analytics' "$f" || { echo "$f lacks analytics rule"; exit 1; }; done
[ "$(wc -w < templates/CLAUDE.growth.md)" -le 450 ] || { echo "managed block over 450 words"; exit 1; }
for s in $SKILLS; do grep -qF "$s" templates/CLAUDE.growth.md || { echo "managed block lacks skill $s"; exit 1; }; done
test -L CLAUDE.md

# 4. Replaced v2 text is gone
SHIP="README.md skills templates"
! rg -n 'full query list|Site Archetype|exactly 10 files' -i $SHIP AGENTS.md || { echo "stale v2 text"; exit 1; }
! rg -n 'append a concise entry to .*Tested Learnings' skills || { echo "unmeasured learnings writeback"; exit 1; }

# 5. Playbook citations come from the evidence record
python3 - <<'PY'
import re
ev = open("specs/EVIDENCE_V3.md", encoding="utf-8").read()
urls = set(re.findall(r"https?://[^\s,)`]+", open("templates/PLAYBOOKS.md", encoding="utf-8").read()))
bad = [u for u in urls if u not in ev]
assert urls and not bad, bad
PY

# 6. Two-pass sandbox install
SANDBOX="$(mktemp -d)"; trap 'rm -rf "$SANDBOX"' EXIT
(cd "$SANDBOX" && bash "$REPO_ROOT/bin/install.sh")
(cd "$SANDBOX" && bash "$REPO_ROOT/bin/install.sh")
for s in $SKILLS; do
  test -f "$SANDBOX/.agents/skills/$s/SKILL.md" && test -L "$SANDBOX/.claude/skills/$s" || { echo "sandbox missing $s"; exit 1; }
done
for t in $TMPLS; do test -f "$SANDBOX/.agents/growth-templates/$t" || { echo "sandbox missing $t"; exit 1; }; done
[ "$(grep -c '<!-- pal-growth:start -->' "$SANDBOX/CLAUDE.md")" -eq 1 ] || { echo "managed block not idempotent"; exit 1; }

# 7. Manifest
python3 - <<'PY'
import json, os, re
m = json.load(open("specs/manifest.json"))
ids = [s["id"] for s in m["specs"]]
for i in [f"{n}-" for n in range(16, 28)]:
    assert any(x.startswith(i) for x in ids), f"spec {i} missing"
status = {s["id"]: s["status"] for s in m["specs"]}
bad = [sid for sid, st in status.items() if st not in ("passed", "pending", "parked")]
assert not bad, bad
# Pending specs are allowed only as a contiguous tail of the active chain.
seen_pending = False
for sid in m["execution_order"]:
    if status[sid] == "passed":
        assert not seen_pending, f"spec {sid} passed after a pending spec"
    else:
        assert status[sid] == "pending", f"spec {sid} is {status[sid]}"
        seen_pending = True
# Parked specs wait on outside input: never in execution_order, always with a reason.
for s in m["specs"]:
    if s["status"] == "parked":
        assert s["id"] not in m["execution_order"], f"parked spec {s['id']} is in execution_order"
        assert s.get("parked_reason"), f"parked spec {s['id']} lacks parked_reason"

# Each spec's YAML header status must match its manifest status.
for s in m["specs"]:
    path = f"specs/{s['id']}.md"
    if not os.path.exists(path):
        path = f"specs/archive/{s['id']}.md"
    assert os.path.exists(path), f"spec file missing: {s['id']}"
    t = open(path, encoding="utf-8").read()
    hm = re.match(r"^# .*\n\n```yaml\n(.*?)\n```", t, re.S)
    assert hm, f"{path}: no YAML header"
    st = re.search(r"^status:\s*\"?([^\"\n]+)\"?\s*$", hm.group(1), re.M)
    assert st, f"{path}: no status"
    assert st.group(1) == s["status"], f"{path}: YAML status {st.group(1)} != manifest {s['status']}"
PY

# 8. North Star goal (spec 35)
grep -qF "Goal Metric" templates/PROPOSAL.template.md || { echo "proposal template lacks Goal Metric"; exit 1; }
grep -qF "Goal Metric" skills/growth-propose/SKILL.md || { echo "growth-propose lacks Goal Metric"; exit 1; }
grep -qF "Goal Metric" skills/growth-measure/SKILL.md || { echo "growth-measure lacks Goal Metric"; exit 1; }
grep -qF "## North Star" templates/STRATEGY.template.md || { echo "STRATEGY template lacks North Star"; exit 1; }
grep -qiF "north star" PURPOSE.md || { echo "PURPOSE.md lacks North Star"; exit 1; }
grep -qiF "search leads" skills/growth-measure/SKILL.md || { echo "growth-measure lacks search leads"; exit 1; }
grep -qiF "clicks" templates/CLAUDE.growth.md || { echo "managed block lacks clicks goal"; exit 1; }
[ "$(wc -w < templates/CLAUDE.growth.md)" -le 450 ] || { echo "managed block over 450 words"; exit 1; }

# 9. Plain-language proposals and index (spec 36)
grep -q "^## Summary" templates/PROPOSAL.template.md || { echo "proposal template lacks Summary"; exit 1; }
grep -q "^## Builder Notes" templates/PROPOSAL.template.md || { echo "proposal template lacks Builder Notes"; exit 1; }
grep -q "## Summary" skills/growth-export/SKILL.md || { echo "growth-export lacks Summary"; exit 1; }
grep -q "proposals/README.md" skills/growth-propose/SKILL.md || { echo "growth-propose lacks proposals/README.md"; exit 1; }
grep -q "proposals/README.md" skills/growth-measure/SKILL.md || { echo "growth-measure lacks proposals/README.md"; exit 1; }
grep -q "proposals/README.md" skills/growth-execute/SKILL.md || { echo "growth-execute lacks proposals/README.md"; exit 1; }
for f in Status "Depends on" "Scoped Files" "AuditHelm Finding" Supersedes Reverts; do
  grep -qF "**$f:**" templates/PROPOSAL.template.md || { echo "proposal template lacks $f"; exit 1; }
done

# 10. Proposal hygiene (spec 37)
for f in templates/PROPOSAL.template.md skills/growth-propose/SKILL.md skills/growth-export/SKILL.md PURPOSE.md; do
  grep -qF "tracker-task" "$f" || { echo "$f lacks tracker-task"; exit 1; }
done
grep -qF "Tracker Type" skills/growth-export/SKILL.md || { echo "growth-export lacks Tracker Type"; exit 1; }
grep -qF "growth-ignored-findings.json" skills/growth-propose/SKILL.md || { echo "growth-propose lacks growth-ignored-findings.json"; exit 1; }
grep -qF "delete NNN" skills/growth-propose/SKILL.md || { echo "growth-propose lacks delete NNN"; exit 1; }
grep -qF "Stale:" skills/growth-execute/SKILL.md || { echo "growth-execute lacks Stale:"; exit 1; }
grep -qF "Stale:" skills/seo-direction/SKILL.md || { echo "seo-direction lacks Stale:"; exit 1; }
grep -qF "Strategy Date" templates/PROPOSAL.template.md || { echo "proposal template lacks Strategy Date"; exit 1; }

# 11. Audit and import scopes (spec 38)
grep -qE "^[0-9]+\. \`audit\` — " skills/growth-propose/SKILL.md || { echo "growth-propose lacks audit scope"; exit 1; }
grep -qE "^[0-9]+\. \`import\` — " skills/growth-propose/SKILL.md || { echo "growth-propose lacks import scope"; exit 1; }
grep -q "## Audit and Import" templates/PROPOSAL.template.md || { echo "proposal template lacks Audit and Import"; exit 1; }
grep -q "already exists" templates/PROPOSAL.template.md || { echo "proposal template lacks already exists"; exit 1; }
grep -q "\*\*Source:\*\*" templates/PROPOSAL.template.md || { echo "proposal template lacks Source"; exit 1; }
grep -q "\`import\`" README.md || { echo "README lacks import"; exit 1; }

# 12. Keyword targeting (spec 39)
grep -q "^## Keyword Map" templates/STRATEGY.template.md || { echo "STRATEGY template lacks Keyword Map"; exit 1; }
grep -q "^## Hubs" templates/STRATEGY.template.md || { echo "STRATEGY template lacks Hubs"; exit 1; }
grep -q "^## SEO Targeting Reference" templates/STRATEGY.template.md || { echo "STRATEGY template lacks SEO Targeting Reference"; exit 1; }
grep -q "\*\*Primary Keyword:\*\*" templates/PROPOSAL.template.md || { echo "proposal template lacks Primary Keyword"; exit 1; }
grep -q "\*\*Secondary Keyword:\*\*" templates/PROPOSAL.template.md || { echo "proposal template lacks Secondary Keyword"; exit 1; }
grep -q "Primary Keyword" skills/growth-propose/SKILL.md || { echo "growth-propose lacks Primary Keyword"; exit 1; }
grep -q "Keyword Map" skills/seo-direction/SKILL.md || { echo "seo-direction lacks Keyword Map"; exit 1; }
grep -q "Winnability" skills/seo-direction/SKILL.md || { echo "seo-direction lacks Winnability"; exit 1; }
grep -q "Winnability" skills/growth-propose/SKILL.md || { echo "growth-propose lacks Winnability"; exit 1; }
grep -q "not cannibalization:" templates/STRATEGY.template.md || { echo "STRATEGY template lacks not cannibalization"; exit 1; }
grep -q "3-5 keywords per call" templates/STRATEGY.template.md || { echo "STRATEGY template lacks 3-5 keywords per call"; exit 1; }
grep -q "unknown_action" templates/STRATEGY.template.md || { echo "STRATEGY template lacks unknown_action"; exit 1; }
if grep -q "batched to the max per call" templates/STRATEGY.template.md; then echo "old batch rule still present"; exit 1; fi

# 13. Content brief (spec 40)
grep -q "^## Content Brief (reference for growth-execute Copy lane)" templates/BLUEPRINTS.md || { echo "BLUEPRINTS lacks Content Brief heading"; exit 1; }
grep -q "\*\*Information gain:\*\*" templates/BLUEPRINTS.md || { echo "BLUEPRINTS lacks Information gain"; exit 1; }
grep -q "\*\*Must cover:\*\*" templates/BLUEPRINTS.md || { echo "BLUEPRINTS lacks Must cover"; exit 1; }
grep -q "\*\*Do not:\*\*" templates/BLUEPRINTS.md || { echo "BLUEPRINTS lacks Do not"; exit 1; }
grep -q "\.palsync/growth-briefs/" templates/BLUEPRINTS.md || { echo "BLUEPRINTS lacks growth-briefs path"; exit 1; }
[ "$(grep -c '^> \*\*Content Brief:\*\*' templates/BLUEPRINTS.md)" -eq 1 ] || { echo "Content Brief pointer is not the single top line in BLUEPRINTS.md"; exit 1; }
grep -qF "This one line covers every blueprint below" templates/BLUEPRINTS.md || { echo "BLUEPRINTS top Content Brief line missing"; exit 1; }
[ "$(grep -n '^> \*\*Content Brief:\*\*' templates/BLUEPRINTS.md | head -1 | cut -d: -f1)" -lt "$(grep -n '^## Blueprint 1:' templates/BLUEPRINTS.md | head -1 | cut -d: -f1)" ] || { echo "Content Brief pointer is not before the first blueprint heading in BLUEPRINTS.md"; exit 1; }
grep -q "\.palsync/growth-briefs/" skills/growth-execute/SKILL.md || { echo "growth-execute lacks growth-briefs path"; exit 1; }
grep -q "Brief: required" skills/growth-propose/SKILL.md || { echo "growth-propose lacks Brief: required"; exit 1; }
grep -q "^### Content Brief (Before Pass A)" skills/growth-execute/SKILL.md || { echo "growth-execute lacks brief step before Pass A"; exit 1; }
grep -q "SEO & Copy Verification" skills/growth-execute/SKILL.md || { echo "growth-execute lacks Copy gate in Step 2"; exit 1; }
grep -q "\.palsync/growth-briefs/" README.md || { echo "README lacks growth-briefs path"; exit 1; }
grep -q "## Content Brief" templates/BLUEPRINTS.md || { echo "BLUEPRINTS lacks Content Brief"; exit 1; }

# 14. SEO scopes (spec 41)
grep -q "these 12 options: 11 scopes" skills/growth-propose/SKILL.md || { echo "growth-propose scope count not updated"; exit 1; }
for sc in snippets decay cannibalization links; do
  grep -qE "^[0-9]+\. \`$sc\` — " skills/growth-propose/SKILL.md || { echo "growth-propose lacks $sc scope"; exit 1; }
  grep -q "\`$sc\`" README.md || { echo "README lacks $sc scope"; exit 1; }
  grep -q "\`$sc\`" templates/STRATEGY.template.md || { echo "STRATEGY template lacks $sc scope"; exit 1; }
done
grep -qE "^12\. \`delete NNN\`" skills/growth-propose/SKILL.md || { echo "growth-propose delete NNN not renumbered to 12"; exit 1; }
grep -qiE "little data|few clicks" skills/growth-propose/SKILL.md || { echo "growth-propose lacks little-data rule"; exit 1; }
grep -q "skipped: not enough history" templates/STRATEGY.template.md || { echo "STRATEGY template lacks skipped: not enough history"; exit 1; }
grep -qi "Google spam policies" templates/STRATEGY.template.md || { echo "STRATEGY template lacks Google spam policies"; exit 1; }
grep -qi "prospect list" templates/STRATEGY.template.md || { echo "STRATEGY template lacks prospect list"; exit 1; }
grep -q "\*\*Link targets" templates/PLAYBOOKS.md || { echo "PLAYBOOKS lacks Link targets"; exit 1; }
[ "$(grep -c '\*\*Link targets' templates/PLAYBOOKS.md)" -eq 6 ] || { echo "PLAYBOOKS does not have Link targets in all 6 sections"; exit 1; }

grep -q "gsc-<period.end>-pos1-7.json" templates/STRATEGY.template.md || { echo "snippets pull can overwrite GSC history"; exit 1; }
grep -q "skipped: no comparable page total" templates/STRATEGY.template.md || { echo "decay lacks page-total rule"; exit 1; }
grep -q "Skip Pass B when the proposal marks" skills/growth-execute/SKILL.md || { echo "growth-execute does not skip Pass B"; exit 1; }

# 15. Extra skills, git setup, landscape location (spec 42)
for s in content-strategy link-building directory-submissions free-tools; do
  grep -qF "$s" bin/install.sh || { echo "install.sh lacks $s"; exit 1; }
  grep -qF "$s" README.md || { echo "README lacks $s"; exit 1; }
  grep -qF "$s" skills/growth-propose/SKILL.md || { echo "growth-propose lacks $s"; exit 1; }
  test -f "$SANDBOX/.agents/skills/$s/SKILL.md" || { echo "sandbox missing $s"; exit 1; }
  test -L "$SANDBOX/.claude/skills/$s" || { echo "sandbox missing .claude symlink for $s"; exit 1; }
done
for ms in product-marketing cro copywriting copy-editing competitor-profiling competitors content-strategy link-building directory-submissions free-tools; do
  if grep -riqE 'ab-testing|conversion-tracking|analytics-tracking|\*\*analytics\*\*|google analytics|google tag manager|\bGA4\b|Analytics, by referring domain|GeoTracker|llmrefs' "$SANDBOX/.agents/skills/$ms"; then
    echo "sandbox marketingskill $ms retains analytics or ab-testing text"
    exit 1
  fi
done
grep -q "competitors/landscape-YYYY-MM-DD.md" skills/growth-init/SKILL.md || { echo "growth-init does not set landscape path"; exit 1; }
grep -q "PRUNE_ROOTS" bin/install.sh || { echo "install.sh prunes outside selected providers"; exit 1; }
grep -q "git init" skills/growth-init/SKILL.md || { echo "growth-init lacks git init"; exit 1; }
grep -q "\.gitignore" skills/growth-init/SKILL.md || { echo "growth-init lacks .gitignore check"; exit 1; }
grep -q "landscape-YYYY-MM-DD" templates/CLAUDE.growth.md || { echo "managed block lacks landscape-YYYY-MM-DD"; exit 1; }
grep -q "landscape-YYYY-MM-DD" PURPOSE.md || { echo "PURPOSE.md lacks landscape-YYYY-MM-DD"; exit 1; }
grep -q "landscape-YYYY-MM-DD" README.md || { echo "README lacks landscape-YYYY-MM-DD"; exit 1; }
[ "$(wc -w < templates/CLAUDE.growth.md)" -le 450 ] || { echo "managed block over 450 words"; exit 1; }

# 16. growth-execute reference split
grep -q "^## Execution Reference (for \`growth-execute\`" templates/PROPOSAL.template.md || { echo "proposal template lacks Execution Reference"; exit 1; }
[ "$(wc -l < skills/growth-execute/SKILL.md)" -le 150 ] || { echo "growth-execute SKILL.md over 150 lines"; exit 1; }

# 17. Site-move skill (spec 50)
head -4 skills/seo-migrate/SKILL.md | grep -q "^name: seo-migrate$" || { echo "seo-migrate lacks name frontmatter"; exit 1; }
for f in bin/install.sh test/installScript.test.js README.md AGENTS.md PURPOSE.md specs/26-v3-verification.md; do grep -q "seo-migrate" "$f" || { echo "$f lacks seo-migrate"; exit 1; }; done
grep -q "redirect-map" skills/seo-migrate/SKILL.md || { echo "seo-migrate lacks redirect map"; exit 1; }
grep -q "audithelm_crawl_pages" skills/seo-migrate/SKILL.md || { echo "seo-migrate lacks audithelm_crawl_pages"; exit 1; }
grep -q "audithelm_backlinks" skills/seo-migrate/SKILL.md || { echo "seo-migrate lacks audithelm_backlinks"; exit 1; }
grep -q "audithelm_gsc_daily" skills/seo-migrate/SKILL.md || { echo "seo-migrate lacks audithelm_gsc_daily"; exit 1; }
grep -q "pal-growth seo reach" skills/seo-migrate/SKILL.md || { echo "seo-migrate lacks seo reach"; exit 1; }
grep -q "pal-growth seo indexnow" skills/seo-migrate/SKILL.md || { echo "seo-migrate lacks IndexNow submit"; exit 1; }

# 18. Playbook SEO trim and skill merge (spec 51)
test ! -d skills/seo-triage && test ! -d skills/seo-striking || { echo "retired skills present"; exit 1; }
for f in audit-workflow.md technical.md content-eeat.md geo-ai-search.md; do test ! -f "skills/palbuilder-seo/references/$f" || { echo "deleted reference present: $f"; exit 1; }; done
grep -q "Audit (merged triage" skills/growth-propose/SKILL.md || { echo "growth-propose lacks merged audit"; exit 1; }
grep -q "never a separate report" skills/growth-propose/SKILL.md || { echo "growth-propose lacks DRAFT-only output rule"; exit 1; }
grep -q "51-playbook-seo-trim" specs/51-playbook-seo-trim.md || { echo "spec 51 missing"; exit 1; }
grep -q "51-playbook-seo-trim" specs/manifest.json || { echo "manifest lacks spec 51"; exit 1; }

echo "SPEC 26 PASSED"
```

## Handoff

None. See Hard Constraint 3.
