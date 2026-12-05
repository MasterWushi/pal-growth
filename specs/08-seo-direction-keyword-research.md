# Spec 08: Keyword Research in `seo-direction`

```yaml
id: "08-seo-direction-keyword-research"
status: "pending"
depends_on:
  - "07-strategy-keyword-universe"
estimated_steps: 8
target_files:
  - "skills/seo-direction/SKILL.md"
  - "MASTER_PLAN.md"
  - "specs/MASTER_PLAN.md"
```

## Goal

Add a keyword discovery and validation step to `seo-direction`. It runs at setup (through `growth-init`, spec 12) and on every sprint refresh. `audithelm_keyword_ideas` finds new keywords with volume; `audithelm_keyword_metrics` adds KD for the short list. The goal is to find the best keywords for each site: real demand in the service area, high business relevance, and a SERP the site can win.

---

## Hard Constraints

1. Candidate keywords come only from real sources: `audithelm_keyword_ideas` rows, GSC rows, product-marketing services × service areas, live autocomplete / People Also Ask via `web-research-mcp`, competitor dossier pages, and owner input. Never invent a keyword "because it sounds likely".
2. Volume comes only from `audithelm_keyword_ideas` or `audithelm_keyword_metrics` rows; KD only from `audithelm_keyword_metrics`. `null` volume is written `no data`, never 0.
3. Respect cost: read `.palsync/growth-keywords.json` before any paid call. Skip an `audithelm_keyword_ideas` call when the same `mode` + `input` + `location` is in `calls` and is younger than 90 days. Skip an `audithelm_keyword_metrics` lookup for a keyword whose stored row is younger than 90 days. Only the owner can force a refresh. Then: at most 12 `audithelm_keyword_ideas` calls on a first run (and 4 on a sprint refresh) unless the owner approves more; show the expected cost from `specs/AUDITHELM_CONTRACT.md` before the calls. Call `audithelm_keyword_metrics` only for the short list (at most 200 keywords), batched to the max per call. Skip rows fetched inside the cache TTL. If the spend cap is reached, stop the calls, mark the rest `unvalidated`, and log it in `Decision Log`.
4. Location comes from the service area in `.agents/product-marketing.md`, at the most specific level the tool supports. Never default to national data for a local business. If no service area is recorded, ask the owner once and stop that step.
5. **Keyword store.** Every paid result is saved to `.palsync/growth-keywords.json` before it is used, so no result is bought twice. Format: `{"version":1,"clientId":..,"location":..,"calls":[{"tool","mode","input","location","date","cost","rowCount"}],"rows":[{"keyword","source","searchVolume","keywordDifficulty","cpc","competition","location","rankPosition","rankUrl","competitor","fetchedAt"}]}`. Merge rows by `keyword` + `location`; keep the newest values. The file is companion state: never put it under `.palsync/cache/` (palsync ignores and may delete that folder), and tell the owner to commit it.

---

## Steps

1. Follow `specs/CHAIN.md` Run protocol steps 1–2. Read `specs/AUDITHELM_CONTRACT.md`, `skills/seo-direction/SKILL.md`, and the spec 07 template sections.
2. Add a new step **"Keyword Discovery & Validation"** after the telemetry step and before relevance scoring, with sub-steps:
   1. **Seeds.** Collect from: GSC (`audithelm_striking_distance` with wide bounds), services × service areas from `product-marketing.md`, competitor dossier page titles/H1s, owner-named terms.
   2. **Expand with AuditHelm.** Call `audithelm_keyword_ideas` in this order: `seeds` mode with the service seeds (max seeds per call from the contract); `site` mode for the client domain; `competitor_ranked` and `gap` modes for the top 3 competitors from `.agents/competitors/` (rank them by SERP overlap). Keep `source`, `rankPosition`, and `rankUrl`.
   2b. **Supplement.** For each service seed, use `web-research-mcp` to collect Google autocomplete suggestions and People Also Ask questions for the service area. Record the source and date.
   3. **Clean.** Lowercase, dedupe, drop brand terms of rivals unless a comparison page is planned, and group into clusters (one cluster = one search intent = one target URL).
   4. **Score.** Build the short list: clusters with volume (or high relevance and `no data`). Call `audithelm_keyword_metrics` on it for KD, and for volume on supplement keywords that have none. Reuse rows inside the cache TTL from the existing `STRATEGY.md`. Rank clusters by volume, Business Relevance, KD, current position, and competitor gap; explain the top 10 in one line each.
   5. **Qualify.** Score Business Relevance 0–100 against `product-marketing.md`. Below 60 → `do-not-chase` and add to `Do-Not-Chase`.
   6. **Map.** Map each cluster to an existing URL (from `audithelm_crawl_pages`) or to the new-page backlog. Flag two URLs on one cluster as cannibalization.
   7. **Write.** Fill `## Keyword Universe` and `### Cluster Summary` in `STRATEGY.md`. Ideas without metrics or SERP validation go to `### Unvalidated Candidates`.
3. Add a **sparse-data branch**: if GSC has fewer than 20 rows, say so in `STRATEGY.md`, and base the tiers on the seeded clusters and SERP checks, not on GSC.
4. Add a **sprint refresh rule**: on a re-run, start from `.palsync/growth-keywords.json`. Make paid calls only for (a) new seeds, new competitors, or new owner terms, (b) ideas calls older than 90 days, and (c) `target`/`mapped` rows older than 90 days. Never refresh `do-not-chase` rows. Report the calls skipped and the money saved, and log changes in `Decision Log`.
5. Add a **tool-missing branch**: if `audithelm_keyword_ideas` is not available or errors, build candidates from the other sources and state the coverage gap in `STRATEGY.md`. If `audithelm_keyword_metrics` is not available or errors, continue with `Volume`/`KD` = `no data`, set those rows to `unvalidated`, and tell the user.
6. Update the skill `description` frontmatter so it mentions keyword discovery.
7. Update `MASTER_PLAN.md` section 3.2, then `cp MASTER_PLAN.md specs/MASTER_PLAN.md`.
8. Run Signs of Success, then commit and hand off.

---

## Signs of Success

```bash
set -euo pipefail
f=skills/seo-direction/SKILL.md
for s in '.palsync/growth-keywords.json' '90 days' '.palsync/cache/' 'Keyword Discovery & Validation' 'audithelm_keyword_ideas' 'competitor_ranked' 'gap' 'audithelm_keyword_metrics' 'autocomplete' 'People Also Ask' 'service area' 'Keyword Universe' 'Cluster Summary' 'Unvalidated Candidates' 'no data' 'cache' 'spend cap' 'cannibalization' 'Decision Log' '200'; do
  grep -qiF "$s" "$f" || { echo "seo-direction missing: $s"; exit 1; }
done
python3 - "$f" <<'PY'
import re, sys
t = open(sys.argv[1], encoding="utf-8").read()
m = re.match(r"^---\n(.*?)\n---\n", t, re.S)
assert m and re.search(r"^name:\s*seo-direction\s*$", m.group(1), re.M), "bad frontmatter"
assert re.search(r"keyword", m.group(1), re.I), "description lacks keyword"
PY
grep -qF 'Keyword Discovery' MASTER_PLAN.md || { echo "MASTER_PLAN not updated"; exit 1; }
cmp -s MASTER_PLAN.md specs/MASTER_PLAN.md || { echo "MASTER_PLAN copies differ"; exit 1; }
echo "SPEC 08 PASSED"
```

## Handoff

Follow `specs/CHAIN.md` Handoff. Next: `09-atomic-proposals`, file `specs/09-atomic-proposals.md`.
