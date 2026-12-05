# Spec 14: README for v2

```yaml
id: "14-readme-v2"
status: "pending"
depends_on:
  - "13-installer-and-deliverables"
estimated_steps: 6
target_files:
  - "README.md"
  - "MASTER_PLAN.md"
  - "specs/MASTER_PLAN.md"
```

## Goal

Make `README.md` match specs 04–13, and fix the install gaps seen in MLC.

---

## Hard Constraints

1. The README must still list every installed skill, template, env var (`PAL_GROWTH_PROVIDERS`, `PAL_GROWTH_DIR`), onboarding step, and sprint step (`AGENTS.md` Doc Sync).
2. Describe only behavior that exists in the repo now. Read the files; do not copy from the specs.

---

## Steps

1. Follow `specs/CHAIN.md` Run protocol steps 1–2. Read `README.md` and the 4 skills.
2. **Install section:**
   - Add a one-shot block: `git clone --depth 1 <repo-url> /tmp/pal-growth && /tmp/pal-growth/bin/install.sh && rm -rf /tmp/pal-growth`. Take the repo URL from `git remote get-url origin`; if there is no remote, use `<repo-url>`.
   - Add: commit or `git init` the target workspace before install, so changes can be rolled back.
   - Add: restart the agent session after install so `/` lists the new skills. `/impeccable` is one entry; `init`, `document`, `critique`, ... are arguments.
3. **Onboarding section:** lead with "Run `/growth-init`". Keep the 7 steps as "what `/growth-init` does", in the skill's order, with the 2 human checkpoints and the Search Console human step.
4. **Keyword research:** a short section: seeds (services × service areas, GSC, competitors) → `audithelm_keyword_ideas` (`seeds`, `site`, `competitor_ranked`, `gap`) + autocomplete / People Also Ask → short list → `audithelm_keyword_metrics` for KD → `STRATEGY.md -> Keyword Universe`. State the limits from `specs/AUDITHELM_CONTRACT.md` (null volume = no data, KD country-level, cache TTL, spend cap, call limits per run). Explain `.palsync/growth-keywords.json`: it saves every paid result, a rerun skips results younger than 90 days, and the owner must commit it. Add it to sprint step 1.
5. **Proposals:** one problem / one decision rule, `Depends on:`, `Owner decision needed:`, and the status values (`DRAFT` → `APPROVED` → `SHIPPED_TEST`, type the value only). Replace any remaining "flip to `Status: APPROVED`" wording.
6. Update `MASTER_PLAN.md` section 3.9, `cp MASTER_PLAN.md specs/MASTER_PLAN.md`, run Signs of Success, commit, and hand off.

---

## Signs of Success

```bash
set -euo pipefail
r=README.md
for s in growth-init seo-direction growth-propose growth-execute PAL_GROWTH_PROVIDERS PAL_GROWTH_DIR 'git clone --depth 1' 'git init' 'restart' '/impeccable' audithelm_keyword_ideas audithelm_keyword_metrics 'Keyword Universe' 'growth-keywords.json' 'People Also Ask' 'no data' 'Depends on' 'Owner decision needed' 'SHIPPED_TEST' 'Search Console' 'onboarding' 'sprint'; do
  grep -qiF "$s" "$r" || { echo "README missing: $s"; exit 1; }
done
for t in CLAUDE.growth.md STRATEGY.template.md PROPOSAL.template.md BLUEPRINTS.md; do grep -qF "$t" "$r"; done
! grep -qE 'Status: Status:' "$r"
! rg -n 'queryPages|getCrawlPages' "$r"
cmp -s MASTER_PLAN.md specs/MASTER_PLAN.md || { echo "MASTER_PLAN copies differ"; exit 1; }
echo "SPEC 14 PASSED"
```

## Handoff

Follow `specs/CHAIN.md` Handoff. Next: `15-v2-verification`, file `specs/15-v2-verification.md`.
