# Spec 39: Keyword Targeting (Keyword Map, Search Intent, Winnability, Cannibalization, Hubs, Data Fixes)

```yaml
id: "39-keyword-targeting"
status: "pending"
depends_on:
  - "38-audit-and-import-scopes"
estimated_steps: 10
target_files:
  - "skills/seo-direction/SKILL.md"
  - "templates/STRATEGY.template.md"
  - "skills/growth-propose/SKILL.md"
  - "templates/PROPOSAL.template.md"
  - "MASTER_PLAN.md"
  - "README.md"
  - "specs/26-v3-verification.md"
```

Read `specs/COMMON_V4.md` first. Research: `~/.cache/web-research-mcp/briefs/20261208-044106-how-do-seo-practitioners-classify-search-0e0c4f.md`, `20261208-044055-internal-linking-and-topic-clusters-hub-d8f8fb.md`, `20261208-045024-how-do-seo-practitioners-detect-real-442dce.md`.

## Goal

Each page tries to rank for 1 or 2 keywords that real searchers use, that match what the page is, and that the site can win. No two pages compete for the same keyword. `seo-direction` owns this. Put long procedures in a new section of `templates/STRATEGY.template.md`: `## SEO Targeting Reference (for seo-direction and growth-propose; not part of STRATEGY.md)`.

## 1. Keyword Map: 1 or 2 keywords per page

- Each indexable target page gets exactly 1 **primary keyword** and at most 1 **secondary keyword**.
- The secondary keyword must have the same search intent as the primary, and the same parent topic. Default test: the two keywords share 3 or more of the top-10 Google results. If not, the secondary needs its own page or goes to the backlog.
- Close variants, synonyms, and questions are **subtopics**, not targets. The content brief (spec 40) covers them in headings and copy.
- A keyword is the target of one page only. This is the main cannibalization prevention rule.
- The primary keyword goes in the title, `H1`, URL (new pages only; never change a live URL only for a keyword), and the first paragraph. The secondary goes in the title or the meta description and one subheading.
- Broad, hard keywords go to hub or home pages. Specific, easier keywords get their own pages.
- Add `## Keyword Map` and `## Hubs` to `STRATEGY.template.md` as new sections. Keep sections 1-8 and their headings unchanged (other files and the spec 26 script reference them).
- One cluster maps to one URL. The primary and secondary keywords of a URL come from its cluster in `## Keyword Universe`.
- `## Keyword Map` columns: URL | primary keyword | secondary keyword | intent | page type | volume/mo | KD | current position | status (`create` / `optimize` / `no action`).
- Add `targetUrl` and `role` (`primary` / `secondary` / `subtopic`) to the keyword store record in `Keyword Discovery Reference`.
- `growth-propose` overlap check: refuse a proposal whose target keyword is the primary or secondary of another URL. A `new-page` needs a keyword with no page in the map.
- Proposal template: replace `Target Keyword Cluster` text with `Primary Keyword` and `Secondary Keyword` fields (keep `Target Keyword Cluster` for the cluster name).

## 2. Search intent from the live results

- For each shortlisted keyword, read the live top-10 Google results with `web-research-mcp` (never guess).
- Record the 3 C's: content type (blog post, product page, category page, tool, video), format (list, how-to, comparison, review), and angle (for example "free", "for small business", "2026").
- Intent label: `informational`, `commercial`, `transactional`, `navigational`, `local`. Dominant intent = the type of 6 or more of the top 10 (default). Otherwise label it `mixed` and name the two types.
- Intent-to-page rubric (table in the reference): `transactional`/`commercial` -> `landing-service`, `pricing`, `comparison`, `alternatives`; `informational` -> `guide-aeo`; `local` -> `landing-service` with local proof; `navigational` (other brand) -> skip unless `comparison`/`alternatives`.
- A keyword whose results do not match the page type that the site can make goes to `Do-Not-Chase` with the reason `intent mismatch`.
- Check intent again every 90 days in the sprint refresh.

## 3. Winnability

- Site strength: backlink totals from `audithelm_dataforseo` (referring domains). It returns totals only, not a list of sites.
- Default KD bands: weak site (few referring domains) -> KD 0-20 first, 20-40 second, above 40 only with a weak result page. Write the bands as defaults.
- Weak result page signals (from the live top 10): forum or user posts in the top 10, old content (2+ years), pages that do not match the intent, few results with the keyword in the title, small or unknown sites.
- Record `Winnability: 1-5` per cluster. It sets proposal `Confidence` for keyword work.

## 4. Cannibalization (two of our pages compete for one search)

**Detection (`seo-direction` Step 7 and `growth-propose` `cannibalization` scope, spec 41):**

1. Map conflicts: two URLs with the same primary or secondary keyword.
2. GSC data: `audithelm_striking_distance` gives only the latest 28-day period (no date options; at most 100 query/page pairs; state this limit). Call it with `{"minImpressions":0,"minPos":0,"maxPos":100}`. Flag a non-brand query where 2 or more URLs each have more than 10% of the query impressions (default) in that period.
3. Flip: save each pull to `.palsync/growth-data/gsc-<period.end>.json`. A flip is a top URL for the query that differs between two saved snapshots. With fewer than 2 snapshots, write `flip: not enough history`.

**Confirm it is harmful before you act:**

- Harmful: the pages serve the same intent, and the top URL flips or the wrong page ranks.
- Not harmful: different intent (for example "learn" vs "buy"), brand queries, or two of our pages in the top 10 with stable positions. Record `not cannibalization: <reason>` and do nothing.
- Check the canonical of each page (`audithelm_page_facts`). Google may already treat one as a copy.
- Low clicks alone is not proof.

**Fixes (choose in this order, one per conflict):**

| Fix | Use when |
| --- | --- |
| Merge + 301 redirect | Same intent, one page is weaker. Move the unique content into the stronger page (more clicks, then more links). Redirect the weaker URL. |
| Differentiate | Both pages must stay. Change the weaker page title, `H1`, and first paragraph to its own keyword and intent. Link the two pages to each other. |
| Canonical tag | Only for near-copy pages that must stay (parameters, print copies). |
| `noindex` | Last option, for a page that must stay and the other fixes do not work. |

- With every fix, change internal links that use the target keyword as link text to point to the winner page.
- Do not remove all mentions of the keyword from the losing page. It can lose other rankings.
- Each fix is one proposal (`tech-seo` for redirect/canonical/noindex, `tier2-page-refresh` for differentiate) with `Goal Metric: clicks`. Measure the clicks of the winner page plus the combined clicks of both pages for the query.

## 5. Hub and cluster plan

- `## Hubs` lists each hub page, its spoke pages, and the links between them.
- Rules: each spoke links to its hub and the hub links to each spoke. Tier 1 and Tier 2 pages are at most 2 clicks from the home page (crawl depth from `audithelm_crawl_pages` or `audithelm_page_facts` when it has it; otherwise check the menus and links). Use different link text for links to the same page (exact, partial, descriptive).

## 6. Keyword data fixes (from client sessions)

Change `Keyword Discovery Reference` in `STRATEGY.template.md` and the matching lines in `seo-direction`:

- `audithelm_keyword_metrics`: 3-5 keywords per call (replace "batched to the max per call"). When a call fails, try each keyword of that call alone once. A keyword that fails alone gets `status: blocked` and the error text in the store. Do not try it again in the same run.
- Cost: estimate per call, not per keyword. Use the cost that the last calls showed (the store records it). Add a 50% buffer. Write the real cost in the Decision Log.
- `audithelm_keyword_ideas` mode `site`: when it returns `unknown_action`, record it and use `seeds` mode with the site's top pages and services. Do not stop.

## Required changes (summary)

1. `seo-direction`: steps for the keyword map, live-result intent, winnability, cannibalization confirm and fix, hubs, data fixes. Pointers to the reference section.
2. `STRATEGY.template.md`: `## Keyword Map`, `## Hubs`, `## SEO Targeting Reference`, updated `Keyword Discovery Reference`.
3. `growth-propose`: keyword overlap refusal; `Winnability` sets `Confidence`.
4. `PROPOSAL.template.md`: `Primary Keyword`, `Secondary Keyword`.
5. `MASTER_PLAN.md`, `README.md`, spec 26 checks.

## Signs of Success

```bash
set -euo pipefail
grep -q "## Keyword Map" templates/STRATEGY.template.md
grep -q "## Hubs" templates/STRATEGY.template.md
grep -q "## SEO Targeting Reference" templates/STRATEGY.template.md
grep -q "Primary Keyword" templates/PROPOSAL.template.md
grep -q "Secondary Keyword" templates/PROPOSAL.template.md
grep -qi "winnability" skills/seo-direction/SKILL.md
grep -qi "not cannibalization" templates/STRATEGY.template.md
grep -q "3-5 keywords per call" templates/STRATEGY.template.md
grep -q "unknown_action" templates/STRATEGY.template.md
if grep -q "batched to the max per call" templates/STRATEGY.template.md; then echo "old batch rule still present"; exit 1; fi
```
