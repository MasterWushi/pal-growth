# Spec 05: Keyword Volume/KD Rule Sync

```yaml
id: "05-keyword-rule-sync"
status: "pending"
depends_on:
  - "04-audithelm-contract"
estimated_steps: 6
target_files:
  - "AGENTS.md"
  - "skills/seo-direction/SKILL.md"
  - "skills/growth-propose/SKILL.md"
  - "skills/growth-execute/SKILL.md"
  - "templates/CLAUDE.growth.md"
  - "templates/STRATEGY.template.md"
  - "templates/PROPOSAL.template.md"
  - "README.md"
  - "MASTER_PLAN.md"
  - "specs/MASTER_PLAN.md"
```

## Goal

Replace the old rule "AuditHelm has no on-demand `keyword_difficulty` or `search_volume`" with one consistent rule based on `audithelm_keyword_ideas` and `audithelm_keyword_metrics`, in every file.

---

## Hard Constraints

1. The owner already edited 4 files with the new rule (uncommitted at the time of writing: `AGENTS.md`, `skills/seo-direction/SKILL.md`, `templates/CLAUDE.growth.md`, `templates/STRATEGY.template.md`). Keep those edits. Correct them only where they conflict with `specs/AUDITHELM_CONTRACT.md`. This spec commits them.
2. Use one canonical rule sentence (below) everywhere, adjusted only for facts from the contract.
3. Competitor keyword gaps come only through `audithelm_keyword_ideas` `gap` mode (or what the contract records). Remove any "no `domain_intersection`" statement that the contract makes false.
4. Keep the `queryPages`/`getCrawlPages` wording in this spec. Spec 06 replaces those names.

Canonical rule (fix the facts in brackets from the contract):

> On-demand search volume and keyword difficulty come from `audithelm_keyword_metrics` ([Google Ads volume at state/city level]; `null` volume means no or low data, never 0; [KD is country-level]; [cached 30 days]; [per-client monthly spend cap]). New keyword ideas, with volume, come from `audithelm_keyword_ideas` ([modes: `seeds`, `site`, `competitor_ranked`, `gap`]); get KD for the short list from `audithelm_keyword_metrics`. Never fabricate KD or volume.

---

## Steps

1. Follow `specs/CHAIN.md` Run protocol steps 1–2. Read `specs/AUDITHELM_CONTRACT.md` and `git diff` for the 4 owner-edited files.
2. `rg -n 'keyword_difficulty|search_volume|never fabricate|KD or volume|KD or search volume' skills templates README.md MASTER_PLAN.md AGENTS.md` and list every hit.
3. Replace every old-rule statement with the canonical rule. In `templates/PROPOSAL.template.md`, the evidence line must ask for volume/KD from `audithelm_keyword_metrics` with fetch date and location, or "no data".
4. In `skills/growth-propose/SKILL.md`, require that a proposal's `Target Keyword Cluster` cites volume/KD (or "no data") from the `STRATEGY.md` keyword section (spec 07 adds it), never a new call per proposal.
5. Make `MASTER_PLAN.md` match, then `cp MASTER_PLAN.md specs/MASTER_PLAN.md`.
6. Run Signs of Success, then commit (include the owner's 4 files) and hand off.

---

## Signs of Success

```bash
set -euo pipefail
FILES="AGENTS.md skills/seo-direction/SKILL.md skills/growth-propose/SKILL.md templates/CLAUDE.growth.md templates/STRATEGY.template.md templates/PROPOSAL.template.md README.md MASTER_PLAN.md"
! rg -n 'does \*\*NOT\*\* provide on-demand `keyword_difficulty`|no\*\* on-demand `keyword_difficulty`|no on-demand `keyword_difficulty`' $FILES \
  || { echo "old KD rule remains"; exit 1; }
for f in $FILES; do
  grep -qF 'audithelm_keyword_metrics' "$f" || { echo "rule missing in $f"; exit 1; }
done
for f in AGENTS.md skills/seo-direction/SKILL.md templates/CLAUDE.growth.md MASTER_PLAN.md; do
  grep -qF 'audithelm_keyword_ideas' "$f" || { echo "ideas tool missing in $f"; exit 1; }
  grep -q 'null' "$f" || { echo "null-volume semantics missing in $f"; exit 1; }
done
cmp -s MASTER_PLAN.md specs/MASTER_PLAN.md || { echo "MASTER_PLAN copies differ"; exit 1; }
echo "SPEC 05 PASSED"
```

After the commit, run `git status --short -- AGENTS.md skills templates`. It must print nothing.
## Handoff

Follow `specs/CHAIN.md` Handoff. Next: `06-audithelm-tool-names`, file `specs/06-audithelm-tool-names.md`.
