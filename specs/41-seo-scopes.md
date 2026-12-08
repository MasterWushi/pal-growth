# Spec 41: SEO Scopes in `growth-propose` (Snippets, Decay, Cannibalization, Links)

```yaml
id: "41-seo-scopes"
status: "pending"
depends_on:
  - "40-content-brief"
estimated_steps: 7
target_files:
  - "skills/growth-propose/SKILL.md"
  - "templates/STRATEGY.template.md"
  - "templates/PLAYBOOKS.md"
  - "templates/PROPOSAL.template.md"
  - "MASTER_PLAN.md"
  - "README.md"
  - "specs/26-v3-verification.md"
```

Read `specs/COMMON_V4.md` first.

## Goal

Add four scopes to `growth-propose` that find click and conversion gains. Put each procedure in `## SEO Targeting Reference` (`STRATEGY.template.md`, spec 39). `SKILL.md` gets one line per scope. Each scope calls `audithelm_*` tools directly. Update the scope count text in `growth-propose` Step 2 ("these 5 invocation scopes") to the new total after specs 37, 38, and 41.

**GSC history:** `audithelm_striking_distance` gives only the latest 28-day period and has no date options. Save each pull to `.palsync/growth-data/gsc-<period.end>.json` (spec 39). Comparisons use saved snapshots. When the needed snapshot does not exist, write `skipped: not enough history` and do not propose. When the data is too small, the scope says so and writes no proposal.

## Scopes

1. **`snippets`** (title and meta description rewrites, positions 1-7; palsync `seo-striking` covers 8-20).
   - Input: `audithelm_striking_distance` with `{"minImpressions":0,"minPos":0,"maxPos":7}` (top 25 queries/pages; state the limit).
   - Default filter: 20 or more impressions in the 28-day period (about 50 in 90 days), position 1-7, click rate below the site's own median for that position band.
   - Proposal: `tier1-page-optimize` or `tier2-page-refresh` with Pass A only (title and meta), `Goal Metric: clicks`. The title keeps the primary keyword. Note that Google rewrites many titles, so measure clicks, not the title shown.
2. **`decay`** (pages that lost clicks).
   - Compare the latest period with the previous saved snapshot (at least 28 days older). Compare with the same period last year only when a snapshot from that time exists. Otherwise skip that comparison.
   - Default flag: a page lost 30% or more clicks and at least 20 clicks.
   - Find the cause before the proposal: rank drop, fewer searches (volume), lower click rate at the same rank (AI answer or new result features), or cannibalization (spec 39).
   - Proposal: `tier2-page-refresh` with a new brief (spec 40), or the cannibalization fix. AuditHelm search-traffic-drop findings go to this scope.
3. **`cannibalization`**: run the detection, confirm, and fix steps of spec 39 section 4. One proposal per confirmed conflict.
4. **`links`** (link building, off-site).
   - `audithelm_dataforseo` gives backlink totals only. Find link targets with `audithelm_keyword_ideas` (`competitor_ranked`, `gap`) to see which competitor pages win, then `web-research-mcp` to find the sites that list or mention them.
   - Target types: review and comparison sites for the category, directories that searchers use, partner and integration pages, pages that name the brand without a link, journalist requests, list articles ("best X for Y"), and a free tool or data page that others link to (that one is a `new-page`).
   - One `off-site` proposal per target type with a prospect list (at most 10: site, URL, why it fits, the ask) and `Owner steps:`.
   - `Goal Metric: clicks`, with `Leads to:` (links raise rank on the target page, which raises clicks). Name the target page.
   - Never propose paid links, link swaps, or link networks (Google spam policies).
   - Add per-business-type link targets to `PLAYBOOKS.md`.

## Order of work for sites with little data

When GSC shows few clicks (default: fewer than 100 clicks in 28 days), `growth-propose` ranks work in this order and says why: (1) commercial pages that match search intent, with briefs, (2) links, (3) snippets and decay. Snippet and decay work needs click data to give results.

## Signs of Success

```bash
set -euo pipefail
for s in snippets decay cannibalization links; do grep -q "\`$s\`" skills/growth-propose/SKILL.md; done
grep -qi "spam" templates/STRATEGY.template.md
grep -qi "prospect" templates/STRATEGY.template.md
grep -qiE "little data|few clicks" skills/growth-propose/SKILL.md
grep -q "not enough history" templates/STRATEGY.template.md
```
