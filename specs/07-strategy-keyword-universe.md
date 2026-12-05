# Spec 07: STRATEGY.md Keyword Universe Section

```yaml
id: "07-strategy-keyword-universe"
status: "pending"
depends_on:
  - "06-audithelm-tool-names"
estimated_steps: 6
target_files:
  - "templates/STRATEGY.template.md"
  - "MASTER_PLAN.md"
  - "specs/MASTER_PLAN.md"
```

## Goal

Give `STRATEGY.md` one place for the researched keyword list (the "Keyword Universe"), and a named place for unvalidated ideas. In MLC the agent renamed the fixed backlog heading "New Page Backlog (SERP-Validated via `web-research-mcp`)" because it had items that were not validated.

---

## Hard Constraints

1. The curated keyword list lives only in `STRATEGY.md`. Not in `product-marketing.md`, `PRODUCT.md`, or proposals (proposals cite rows). The raw rows and the log of paid calls live in `.palsync/growth-keywords.json` (spec 08). `STRATEGY.md` names that file as its data source.
2. Volume and KD cells hold values from `audithelm_keyword_ideas` / `audithelm_keyword_metrics` or the literal `no data`. Never an estimate.
3. Keep every existing section and heading of the template. Add; do not rename.

---

## Steps

1. Follow `specs/CHAIN.md` Run protocol steps 1–2. Read `specs/AUDITHELM_CONTRACT.md` and `templates/STRATEGY.template.md`.
2. Add `## Keyword Universe` after the tier map section, with:
   - A header line: `Location:` (the location string sent to `audithelm_keyword_metrics`), `Last refreshed:`, `Rows:`, `Metrics calls this month:`.
   - A table with the columns: `Keyword | Cluster | Source | Location | Volume | KD | Intent | Business Relevance | Mapped URL | Status | Fetched`.
   - Allowed `Source` values: `ideas-seeds`, `ideas-site`, `ideas-competitor`, `ideas-gap`, `gsc`, `service-area`, `autocomplete`, `paa`, `competitor`, `owner`.
   - Allowed `Status` values: `target`, `unvalidated`, `do-not-chase`, `mapped` (already ranks on the mapped URL).
   - A note: `Volume` is `no data` when the tool returns `null`; `KD` is country-level; raw rows and paid-call history are in `.palsync/growth-keywords.json`; see the refresh rule in `seo-direction`.
3. Add a `### Cluster Summary` table under it: `Cluster | Total Volume | Median KD | Best Mapped URL | Tier | Action`.
4. Under the new-page backlog section, add `### Unvalidated Candidates` for ideas without SERP validation or without metrics, with the reason per row. Keep the existing SERP-validated heading for validated items only.
5. Update `MASTER_PLAN.md` section 3.6 to list the new sections, then `cp MASTER_PLAN.md specs/MASTER_PLAN.md`.
6. Run Signs of Success, then commit and hand off.

---

## Signs of Success

```bash
set -euo pipefail
f=templates/STRATEGY.template.md
for s in '## Keyword Universe' '### Cluster Summary' '### Unvalidated Candidates' 'Keyword | Cluster | Source | Location | Volume | KD | Intent | Business Relevance | Mapped URL | Status | Fetched' 'no data' 'Location:' 'Do-Not-Chase' 'Decision Log'; do
  grep -qF "$s" "$f" || { echo "missing in template: $s"; exit 1; }
done
grep -qF 'SERP-Validated' "$f" || { echo "existing backlog heading was removed"; exit 1; }
grep -qF 'Keyword Universe' MASTER_PLAN.md || { echo "MASTER_PLAN not updated"; exit 1; }
cmp -s MASTER_PLAN.md specs/MASTER_PLAN.md || { echo "MASTER_PLAN copies differ"; exit 1; }
echo "SPEC 07 PASSED"
```

## Handoff

Follow `specs/CHAIN.md` Handoff. Next: `08-seo-direction-keyword-research`, file `specs/08-seo-direction-keyword-research.md`.
