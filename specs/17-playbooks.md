# Spec 17: Evidence Playbooks

```yaml
id: "17-playbooks"
status: "pending"
depends_on:
  - "16-business-profile"
estimated_steps: 5
target_files:
  - "templates/PLAYBOOKS.md"
```

## Goal

One file tells each skill what matters most for the business type, in priority order, with sources. Skills load only the matching section, so the fix adds little context.

## Hard Constraints

1. Follow `specs/CHAIN.md` Run protocol and Guardrails.
2. Every claim comes from `specs/EVIDENCE_V3.md` sections B, C, or D. Copy numbers exactly. Cite the URL on the same line. Do not add claims from memory.
3. Add the evidence-quality caveat (expert survey, correlational, vendor numbers, G2 bias) at the top.
4. Max 150 lines. Each section is self-contained, so a skill can read one section only.
5. `templates/` is copied as a whole folder by `bin/install.sh`. Do not touch the installer here (spec 24 owns docs and counts).

## File layout (`templates/PLAYBOOKS.md`)

Top: purpose, how skills use it ("read `.palsync/growth-profile.json`, then read only `## <playbook>`"), the caveat, and the mapping from `businessType` to playbook (from `specs/CHAIN_V3.md`).

Each section `## b2b-saas`, `## local-service`, `## generic` has the same 8 subsections:

1. **Order of work** — numbered priorities.
2. **Tier 1 pages** — the page types that count as money pages.
3. **Page types and blueprints** — mapped to `BLUEPRINTS.md` names (spec 18 adds the SaaS ones: `alternatives`, `integration`, `use-case`, `pricing`).
4. **Keyword rules** — location level, how to value keywords (b2b-saas: buying intent and deal size, not volume; local: service × area coverage), competitor source (b2b-saas: sales calls and lost deals first, then SERP overlap).
5. **Off-site levers** (owner action) — b2b-saas: G2/Capterra profiles, listicles, Reddit, digital PR, links. local-service: GBP primary category, review flow and count, NAP and citations. generic: links and digital PR.
6. **AI visibility** — crawler access check; referring domains; answer-first, Q&A, neutral tone; citations drift, so track a fixed prompt set over time.
7. **CRO priorities** — b2b-saas: positioning clarity, one primary CTA, visible pricing, checkable proof, demo vs trial fit, self-reported attribution field. local-service: service + place + next action in first two lines, proof above the fold, easy call on mobile, short form. All: fix confirmed breakage first; low traffic → dated before/after, one change at a time.
8. **Primary KPIs and leading signals** — b2b-saas: demos, trials, pipeline; leading: GSC on BOFU URLs, AI mention rate. local-service: calls, quote requests; leading: GSC, map-pack data from AuditHelm. generic: the profile's `primaryConversion`.

Plus **Do not prioritize** in each section (for example: design polish with no CRO root cause; volume-led keyword lists; low-impact GBP factors for local; informational content first for sales-led SaaS).

`## generic` opens with: "No type-specific evidence yet. Recommendations follow Google guidance and cross-type rules (`EVIDENCE_V3.md` D). Tell the owner."

## Steps

1. Run the Run protocol steps 1–2. Read `specs/EVIDENCE_V3.md` and `templates/BLUEPRINTS.md`.
2. Write the file. Check each number against `EVIDENCE_V3.md`.
3. Run Signs of Success. Commit `feat(spec-17): add evidence playbooks per business type`. Do the Handoff.

## Signs of Success

```bash
set -euo pipefail
f=templates/PLAYBOOKS.md
test -s "$f"
[ "$(wc -l < "$f")" -le 150 ] || { echo "too long"; exit 1; }
for h in '## b2b-saas' '## local-service' '## generic'; do grep -qF "$h" "$f" || { echo "missing $h"; exit 1; }; done
for s in 'Order of work' 'Tier 1 pages' 'Keyword rules' 'Off-site levers' 'AI visibility' 'CRO priorities' 'Primary KPIs' 'Do not prioritize' 'growth-profile.json' 'No type-specific evidence yet'; do
  grep -qF "$s" "$f" || { echo "missing: $s"; exit 1; }
done
for n in '17.1%' '46.0%' '87.4%' '32%' '33%'; do grep -qF "$n" "$f" || { echo "missing number $n"; exit 1; }; done
python3 - "$f" <<'PY'
import re, sys
ev = open("specs/EVIDENCE_V3.md", encoding="utf-8").read()
urls = set(re.findall(r"https?://[^\s,)`]+", open(sys.argv[1], encoding="utf-8").read()))
bad = [u for u in urls if u not in ev]
assert urls, "no citations"
assert not bad, f"URLs not in EVIDENCE_V3.md: {bad}"
PY
echo "SPEC 17 PASSED"
```

## Handoff

Follow `specs/CHAIN.md` Handoff. Next: `18-saas-blueprints`, file `specs/18-saas-blueprints.md`.
