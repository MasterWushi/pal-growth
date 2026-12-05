# Spec 30: More Playbooks

```yaml
id: "30-more-playbooks"
status: "passed"
depends_on:
  - "29-learning-loop"
estimated_steps: 6
target_files:
  - "templates/PLAYBOOKS.md"
  - "specs/EVIDENCE_V3.md"
  - "skills/seo-direction/SKILL.md"
  - "skills/growth-propose/SKILL.md"
  - "skills/growth-execute/SKILL.md"
  - "skills/growth-init/SKILL.md"
  - "templates/CLAUDE.growth.md"
  - "AGENTS.md"
  - "MASTER_PLAN.md"
  - "specs/MASTER_PLAN.md"
  - "README.md"
  - "specs/29-learning-loop.md"
  - "specs/manifest.json"
```

## Goal

Add evidence-backed `## ecommerce`, `## professional-services`, and `## publisher` sections to `templates/PLAYBOOKS.md`, so these business types stop falling back to `generic`. Record every new URL in `specs/EVIDENCE_V3.md`. Update every skill and doc that maps `businessType` to a playbook. `generic` remains only for `other`.

## Hard Constraints

1. Follow `specs/CHAIN.md` Run protocol and Guardrails. No paid calls. Never run `bin/install.sh` in the repo root.
2. Use only claims in `/tmp/pal-growth-playbook-research.md`. Drop every item marked UNVERIFIED (for example the TaxDome `58%`, the ecomseo `52%`/`31%` split, the Baymard `270%` review claim, the octo `6.1%` conversion average, and the newsletter `1%` of traffic).
3. Do not change the spec 28 or spec 29 rules, the analytics rules, or spec 27. Do not add blueprints.
4. `MASTER_PLAN.md` and `specs/MASTER_PLAN.md` stay identical (`cmp`). Edit `AGENTS.md`; never replace the `CLAUDE.md` symlink.
5. Keep each `SKILL.md` under 200 lines with intact YAML frontmatter.
6. No new shipped files.

## Required changes

1. **`templates/PLAYBOOKS.md` sections.** Add `## ecommerce`, `## professional-services`, and `## publisher` between `## local-service` and `## generic`, in the existing format: 8 numbered items, `Do not prioritize`, cited URLs, effect sizes in backticks. Each item 1 is the **Order of work**. Each item 3 names the closest-fit blueprint and states that no category/product/article/bio blueprint exists; do not add blueprints. `professional-services` adds an `**Evidence caveat:**` line: agency guides and single-firm case studies, not controlled tests. Use HOTH `1.5` citing responses per product page (not `1.6`). Use the exact Clio wording: `` `67%` of `1,000` law firms did not reply to an emailed enquiry (Clio 2024 Legal Trends, reported by https://www.octoagency.io/blog/professional-services-website-conversion-rate-statistics) ``. Update the mapping line so only `other` maps to `## generic`.
2. **`specs/EVIDENCE_V3.md`.** Add `## F.` with one bullet per new URL: claim, `Quote: "<short verbatim>"`, URL, `(fetched 2026-12-05)`. Update the section D "Playbooks" line and the source-material line. Spec 26 section 5 fails when any `PLAYBOOKS.md` URL is absent here.
3. **Mapping updates.** Enumerate the 6 business types in `seo-direction` Step 1.4, `growth-propose` Step 0, `growth-execute` Step 0.3, `growth-init` Step 0b.4, `templates/CLAUDE.growth.md`, `AGENTS.md`, `MASTER_PLAN.md`, and `README.md` (install list, `growth-init` Mermaid `businessType` branches, onboarding mapping prose). In `seo-direction` Step 4 Tier 1 and `growth-propose` Step 2 `site-wide`, add the ecommerce, professional-services, and publisher lists taken from each section's item 1/2. Relabel `generic` as `other`.
4. **Spec 29 check maintenance.** Change the manifest assertion `assert m["execution_order"][-1] == "29-learning-loop"` to `assert "29-learning-loop" in m["execution_order"]`, matching spec 28's membership check, because spec 30 now follows it. No rule changes.
5. **Manifest.** Add `30-more-playbooks` to `execution_order` after `29-learning-loop` and a spec object with `status: "passed"` after the checks pass.

## Steps

1. Run the Run protocol steps 1–2. Read the target files, `specs/29-learning-loop.md`, and the research brief.
2. Write the spec, then apply the changes to `PLAYBOOKS.md`, `EVIDENCE_V3.md`, the skills, the rules, MASTER_PLAN, and README.
3. Copy `MASTER_PLAN.md` to `specs/MASTER_PLAN.md`. Add the manifest entry and `execution_order` item.
4. Run Signs of Success, the spec 26 sections 1–5 and 7 check (no sandbox install), the spec 28 check, and the spec 29 check. Validate the README Mermaid diagrams with `npx -y @mermaid-js/mermaid-cli`. Do the Handoff.

## Signs of Success

```bash
set -euo pipefail
test -s specs/30-more-playbooks.md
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
for h in '## ecommerce' '## professional-services' '## publisher' '## generic'; do
  grep -qxF "$h" templates/PLAYBOOKS.md || { echo "PLAYBOOKS missing $h"; exit 1; }
done
grep -qF '`ecommerce` -> `## ecommerce`' templates/PLAYBOOKS.md
grep -qF '`professional-services` -> `## professional-services`' templates/PLAYBOOKS.md
grep -qF '`publisher` -> `## publisher`' templates/PLAYBOOKS.md
grep -qF '`other` -> `## generic`' templates/PLAYBOOKS.md
grep -qF '`67%` of `1,000` law firms did not reply to an emailed enquiry (Clio 2024 Legal Trends, reported by https://www.octoagency.io/blog/professional-services-website-conversion-rate-statistics)' templates/PLAYBOOKS.md
grep -qF '`12.4` citing responses per page vs `1.5` for products' templates/PLAYBOOKS.md
grep -qF '**Evidence caveat:**' templates/PLAYBOOKS.md
grep -qF 'closest fit; `BLUEPRINTS.md` has no `category` or `product` blueprint' templates/PLAYBOOKS.md
grep -qF 'no partner-bio or case-study blueprint exists' templates/PLAYBOOKS.md
grep -qF 'no article or topic-hub blueprint exists' templates/PLAYBOOKS.md
grep -qF '`ecommerce`: confirmed cart/checkout breakage' skills/growth-propose/SKILL.md
grep -qF '`professional-services`: confirmed lead-response/form breakage' skills/growth-propose/SKILL.md
grep -qF '`publisher`: Discover eligibility' skills/growth-propose/SKILL.md
grep -qF '`ecommerce`: category/listing pages' skills/seo-direction/SKILL.md
grep -qF '`professional-services`: practice/service' skills/seo-direction/SKILL.md
grep -qF '`publisher`: articles' skills/seo-direction/SKILL.md
for f in skills/seo-direction/SKILL.md skills/growth-propose/SKILL.md skills/growth-execute/SKILL.md skills/growth-init/SKILL.md templates/CLAUDE.growth.md AGENTS.md MASTER_PLAN.md README.md; do
  grep -qF '`ecommerce`' "$f" || { echo "$f missing ecommerce mapping"; exit 1; }
  grep -qF '`professional-services`' "$f" || { echo "$f missing professional-services mapping"; exit 1; }
  grep -qF '`publisher`' "$f" || { echo "$f missing publisher mapping"; exit 1; }
done
! rg -q 'all other types' skills templates README.md AGENTS.md MASTER_PLAN.md
python3 - <<'PY'
import re
ev = open("specs/EVIDENCE_V3.md", encoding="utf-8").read()
urls = set(re.findall(r"https?://[^\s,)`]+", open("templates/PLAYBOOKS.md", encoding="utf-8").read()))
bad = [u for u in urls if u not in ev]
assert urls and not bad, bad
section_f = ev.split("## F. Playbooks", 1)[1]
assert section_f.count("(fetched 2026-12-05)") >= 25, "section F evidence bullets missing"
for u in ["https://baymard.com/lists/cart-abandonment-rate", "https://lawrank.com/seo-for-lawyers/local-seo/", "https://www.instantpress.co/blog/google-discover-statistics-2026"]:
    assert u in section_f, u
PY
python3 - <<'PY'
import json
m = json.load(open("specs/manifest.json"))
ids = [s["id"] for s in m["specs"]]
assert "30-more-playbooks" in ids, "spec 30 missing"
assert "30-more-playbooks" in m["execution_order"], "execution_order"
by_id = {s["id"]: s["status"] for s in m["specs"]}
assert by_id["27-first-party-analytics"] == "pending", "27 must stay pending"
assert by_id["28-proposal-safety"] == "passed", "28 not passed"
assert by_id["29-learning-loop"] == "passed", "29 not passed"
assert by_id["30-more-playbooks"] == "passed", "30 not passed"
PY
grep -qF 'assert "29-learning-loop" in m["execution_order"]' specs/29-learning-loop.md
command -v npx >/dev/null && npx -y @mermaid-js/mermaid-cli -i README.md -o /tmp/mmd30-out.md
echo "SPEC 30 PASSED"
```

## Handoff

None. This spec follows the v3 chain. Spec 27 stays pending for `specs/ANALYTICS_CONTRACT.md`.
