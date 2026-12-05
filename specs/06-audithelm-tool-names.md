# Spec 06: Real AuditHelm Tool Names and GSC Bounds

```yaml
id: "06-audithelm-tool-names"
status: "pending"
depends_on:
  - "05-keyword-rule-sync"
estimated_steps: 7
target_files:
  - "skills/seo-direction/SKILL.md"
  - "skills/growth-propose/SKILL.md"
  - "skills/growth-execute/SKILL.md"
  - "templates/CLAUDE.growth.md"
  - "templates/STRATEGY.template.md"
  - "templates/PROPOSAL.template.md"
  - "README.md"
  - "MASTER_PLAN.md"
  - "specs/MASTER_PLAN.md"
  - "AGENTS.md"
```

## Goal

Replace AuditHelm API action names (`queryPages`, `getCrawlPages`) with the MCP tool names that agents actually see, and stop the false "no data" result from default GSC bounds.

---

## Hard Constraints

1. Use only names and inputs recorded in `specs/AUDITHELM_CONTRACT.md`. Do not guess.
2. Do not change the keyword volume/KD rule text. Spec 05 already synced it. If a sentence holds both a tool name and the KD rule, change only the tool name.
3. Leave `specs/01-*.md`, `specs/02-*.md`, `specs/03-*.md` unchanged. They are history.

---

## Steps

1. Follow `specs/CHAIN.md` Run protocol steps 1–2. Read `specs/AUDITHELM_CONTRACT.md`.
2. `rg -n 'queryPages|getCrawlPages' skills templates README.md MASTER_PLAN.md specs/MASTER_PLAN.md AGENTS.md` and list every hit.
3. Map names:
   - GSC queries/pages → `audithelm_striking_distance` (full query list) and `audithelm_triage` (top 10 + totals).
   - Crawl inventory → `audithelm_crawl_pages`; per-URL facts → `audithelm_page_facts`.
   - Monthly snapshot → `audithelm_dataforseo`.
   - State the CLI fallback once per skill: `palsync audithelm <command> --json` (offline helper, allowed).
4. In `skills/seo-direction/SKILL.md` telemetry step, add a **GSC bounds rule**: always call `audithelm_striking_distance` with `{"minImpressions":0,"minPos":0,"maxPos":100}` for a full pull. The default bounds return only striking-distance rows and can return "No Search Console data is stored" when data exists. Add the row-cap fact from the contract (fixed cap or parameter).
5. Add the same bounds rule, one line, to `templates/CLAUDE.growth.md`.
6. Make `MASTER_PLAN.md` match, then `cp MASTER_PLAN.md specs/MASTER_PLAN.md`.
7. Run Signs of Success, then commit and hand off per `specs/CHAIN.md`.

---

## Signs of Success

```bash
set -euo pipefail
! rg -n 'queryPages|getCrawlPages' skills templates README.md MASTER_PLAN.md specs/MASTER_PLAN.md AGENTS.md \
  || { echo "stale API action names remain"; exit 1; }
for f in skills/seo-direction/SKILL.md templates/CLAUDE.growth.md; do
  grep -qF '"minImpressions":0' "$f" || grep -qF 'minImpressions: 0' "$f" || { echo "bounds rule missing in $f"; exit 1; }
done
for t in audithelm_striking_distance audithelm_crawl_pages; do
  grep -qF "$t" skills/seo-direction/SKILL.md || { echo "seo-direction missing $t"; exit 1; }
  grep -qF "$t" MASTER_PLAN.md || { echo "MASTER_PLAN missing $t"; exit 1; }
done
cmp -s MASTER_PLAN.md specs/MASTER_PLAN.md || { echo "MASTER_PLAN copies differ"; exit 1; }
echo "SPEC 06 PASSED"
```

## Handoff

Follow `specs/CHAIN.md` Handoff. Next: `07-strategy-keyword-universe`, file `specs/07-strategy-keyword-universe.md`.
