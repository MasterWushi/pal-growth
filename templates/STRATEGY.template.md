# SEO & Growth Strategy (`STRATEGY.md`)

- **Last Updated:** YYYY-MM-DD
- **Marketing Revision:** `<git hash of .agents/product-marketing.md at this run, or "no git">`
- **Profile confirmedAt:** YYYY-MM-DD (from `.palsync/growth-profile.json`)
- **Business Type:** `<from .palsync/growth-profile.json: businessType / salesMotion>`
- **Primary Conversion Goal:** `<from .palsync/growth-profile.json: primaryConversion>`
- **Telemetry Sources:** AuditHelm (`audithelm_striking_distance` GSC, `audithelm_crawl_pages`, `audithelm_page_facts`, `audithelm_dataforseo` monthly snapshots) + `web-research-mcp` (live SERP & competitor inspection)
- **GSC Row Counts:** `<queries> queries / <pages> pages / <pairs> query-page pairs (capped at 25/25/100)` / `no data`

> **AuditHelm Telemetry Limits:** AuditHelm provides GSC (`audithelm_striking_distance` at most 25 top queries, 25 top pages, and 100 query/page pairs per period; not a full list; `audithelm_triage` top 10 + totals), audit findings and rule results (`audithelm_triage`: active findings only; `results[]` hides `healthy`/`not_applicable`; join by `reqId`; up to 5000 rows, no size guard) plus rule text (`audithelm_requirements`, cap 300), crawl inventory (`audithelm_crawl_pages`, per-URL facts `audithelm_page_facts`), and monthly DataForSEO snapshots (`audithelm_dataforseo`) (backlinks, referring domains, Maps pack, Lighthouse lab scores, `competitors_domain`, LLM mentions, tracked AI Overview citations, GBP info/reviews, spam scores). On-demand search volume and keyword difficulty come from `audithelm_keyword_metrics` (Google Ads volume at state/city level; `null` volume means no or low data, never 0; keyword difficulty is country-level; cached 30 days; per-client monthly spend cap). New keyword ideas with real volume come from `audithelm_keyword_ideas` (`mode`: `seeds`, `site`, `competitor_ranked`, or `gap` = keywords a competitor ranks for and the client does not); shortlist the ideas, then get KD from `audithelm_keyword_metrics`. Use `web-research-mcp` for live SERP validation and never fabricate KD, search volume, or AI metrics.

---

## North Star

All work must raise search clicks or conversions from those clicks.

- **Target:** `<e.g., 1,200 GSC clicks and 40 search leads per 28 days by YYYY-MM-DD>`

| Period | GSC Clicks | Search Leads | Conversion Rate | Source | Date |
| --- | --- | --- | --- | --- | --- |
| `<YYYY-MM-DD to YYYY-MM-DD>` | `<clicks>` / `no data` | `<owner-reported search leads>` / `no data: conversions (owner did not report search leads)` | `<search leads ÷ GSC clicks>` / `no data` | `audithelm_striking_distance` + owner | YYYY-MM-DD |

> **Fill rule:** `seo-direction` fills this table on each run from `audithelm_triage` -> `searchConsole.clicks` and its `periodStart`..`periodEnd`, and asks the owner once for search-lead counts for those exact dates (and for the pre-publish baseline period when it is missing). Never sum the capped `audithelm_striking_distance` rows into a site total. Write `no data` for clicks when there is no total, and for the rate when clicks are 0 (undefined). `growth-measure` adds one row per measured run. Search leads are owner-reported leads whose "How did you hear about us?" answer is a search source (Google, search, AI assistant). Never estimate conversions. When the first-party analytics source is configured, it replaces the owner count.

---

## 1. Site Template Map & 80/20 Tiers

Group crawled URLs (`audithelm_crawl_pages`) by PalBuilder template/archetype and assign 80/20 priority tiers. **Tiers come from `PLAYBOOKS.md -> <playbook> -> Tier 1 pages`.**
- **Tier 1 (Max 5–10 Money Pages):** Highest revenue/conversion impact per `PLAYBOOKS.md`; receives full SEO + Copy + `/impeccable layout` + steering + `polish`.
- **Tier 2 (Supporting Pages):** Secondary commercial, workflow, or supporting pages; receives SEO + Copy + `/impeccable normalize` + `polish`.
- **Tier 3 (Long-Tail & Guides/Blog):** Informational and AEO pages; inherits template fixes + `seo-autofix`.

> Replace the example rows below with the site's actual templates/URLs matching `.agents/growth-templates/PLAYBOOKS.md` -> `<playbook>`:

| Playbook Example | Template / Archetype | Blueprint (`BLUEPRINTS.md`) | URL Pattern | Page Count | Assigned Tier | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `b2b-saas` | Homepage / Product | `landing-service` | `/`, `/product/*` | 0 | Tier 1 | Core positioning + primary CTA |
| `b2b-saas` | Pricing | `pricing` | `/pricing` | 0 | Tier 1 | Visible starting price, cost drivers, 3 tiers |
| `b2b-saas` | Comparison / Alternatives | `comparison`, `alternatives` | `/compare/*`, `/alternatives/*` | 0 | Tier 1 | BOFU sales pages; requires `<90d` dossier; link from product & pricing |
| `b2b-saas` | Integration / Use-Case | `integration`, `use-case` | `/integrations/*`, `/use-cases/*` | 0 | Tier 2 | Workflow with real UI + segment proof |
| `b2b-saas` | AEO Guide / Blog | `guide-aeo` | `/guides/*` | 0 | Tier 3 | Direct answer + internal links to Tier 1/2 |
| `local-service` | Service / Service-Area | `landing-service` | `/services/*` | 0 | Tier 1 | Dedicated page per service + geo relevance |

---

## Keyword Universe

The researched keyword list for this site. This is the only curated keyword list: `product-marketing.md`, `PRODUCT.md`, and proposals do not hold one (proposals cite rows from this table).

- **Location:** `<location string sent to audithelm_keyword_metrics, e.g., Utah or Provo,Utah,United States>`
- **Last refreshed:** YYYY-MM-DD
- **Rows:** 0
- **Metrics calls this month:** 0
- **Data source:** `.palsync/growth-keywords.json`

| Keyword | Cluster | Source | Location | Volume | KD | Intent | Stage | Relevance (ICP/Offer/Stage/Intent = total) | Mapped URL | Status | Fetched |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `<keyword>` | `<cluster>` | `ideas-seeds` | `<location>` | `<searchVolume>` / `no data` | `<keywordDifficulty>` / `no data` | `commercial` / `transactional` / `informational` / `navigational` | `BOFU` / `MOFU` / `TOFU` | `<0-30>/<0-30>/<25|15|5>/<0-15> = <0-100>` | `/<slug>` / `—` | `target` | YYYY-MM-DD |

- **Allowed `Source` values:** `ideas-seeds`, `ideas-site`, `ideas-competitor`, `ideas-gap`, `gsc`, `service-area`, `autocomplete`, `paa`, `competitor`, `owner`.
- **Allowed `Status` values:** `target`, `unvalidated`, `do-not-chase`, `mapped` (already ranks on the mapped URL).

> **Note:** `Volume` and `KD` hold only values from `audithelm_keyword_ideas` / `audithelm_keyword_metrics`, or the literal `no data`. Never estimate them. `Volume` is `no data` when the tool returns `null` (never 0). `KD` is country-level. Raw rows and the paid-call history are in `.palsync/growth-keywords.json`. See the refresh rule in `seo-direction`.

### Cluster Summary

| Cluster | Total Volume | Median KD | Best Mapped URL | Tier | Winnability (Ref. Domains / SERP) | Action |
| --- | --- | --- | --- | --- | --- | --- |
| `<cluster>` | `<sum of Volume rows>` / `no data` | `<median KD>` / `no data` | `/<slug>` | Tier 1 | `<ref domains vs top competitor; SERP proxy>` | `optimize existing` / `new page` / `new page (BOFU low/no-data target)` / `do-not-chase` |

> A `BOFU` cluster with low or `no data` volume can still be a target; mark it in `Action`.

---

## 2. Do-Not-Chase (Disqualified Queries & Topics)

> **Hard Rule:** Any GSC query or candidate topic with **Business Relevance < 60/100** goes here regardless of impressions, clicks, or ranking position. Both `seo-*` skills and `growth-propose` must hard-filter out every entry in this table.

| Query / Topic | Current Impressions / Position (AuditHelm) | Business Relevance (0–100) | Disqualification Reason | Date Added |
| --- | --- | --- | --- | --- |
| `<example: free template pdf>` | `1,200 / pos 8.4` | `25` | Zero purchase intent; mismatches ICP | YYYY-MM-DD |

---

## 3. Competitor Landscape & Exploitable Gaps

> **Source Order & Freshness Rule:** Source competitors in order: (1) owner-named competitors from sales calls and lost deals (`b2b-saas` / `professional-services`), (2) `competitors_domain` overlap (`audithelm_dataforseo`), (3) live SERP overlap (`web-research-mcp`). Every comparison or alternatives proposal (`comparison` / `alternatives`) requires a dated `.agents/competitors/<slug>.md` dossier `<90` days old with verified source URLs.

| Competitor | Source | Dossier Path | Dossier Date | Freshness (`<90d`?) | AuditHelm Overlap (`competitors_domain`) | Exploitable Gap (`web-research-mcp` Verified) |
| --- | --- | --- | --- | --- | --- | --- |
| `<Competitor Name>` | `sales-calls` / `competitors_domain` / `serp` | `.agents/competitors/<slug>.md` | YYYY-MM-DD | `FRESH (<90d)` / `STALE (>90d)` | `<overlap signal>` | `<weak SERP / missing feature / pricing gap>` |

### Customer Language

Exact buyer phrases and objections for copy/CRO proposals (`local-service`: mined from AuditHelm GBP reviews; other types: owner-supplied quotes and sales-call notes; write `no data` and source/tool if none available).

| Exact Quote / Phrase | Context / Objection | Source | Date |
| --- | --- | --- | --- |
| `"<exact buyer quote>"` | `<pain point / objection / switching trigger>` | `GBP review` / `sales call` / `owner quote` | YYYY-MM-DD |

---

## 4. Priority Existing Pages & Templates (1 Primary Cluster Per URL)

Map exactly **one** primary keyword cluster per URL. Every target cluster must score `>= 60/100` business relevance and must not appear in `Do-Not-Chase`.

| URL / Template | Tier | Blueprint | Primary Keyword Cluster | AuditHelm Baseline (Clicks / Impr / Pos) | Primary Action Needed |
| --- | --- | --- | --- | --- | --- |
| `/<slug>` | Tier 1 | `landing-service` | `<primary cluster>` | `<clicks / impr / pos>` | `tier1-page-optimize` / `template-update` |

---

## 5. Cannibalization & Internal Linking Fixes

Track competing URLs targeting the same intent and assign one deterministic resolution (`consolidate + redirect`, `differentiate intent`, or `canonicalize + re-link`).

| Competing URLs | Shared Query / Intent | Resolution Type | Target Canonical / Winner | Internal Link Updates Required |
| --- | --- | --- | --- | --- |
| `/url-a` vs `/url-b` | `<query>` | `consolidate + redirect` / `differentiate intent` / `canonicalize + re-link` | `/winner` | `<source pages -> /winner>` |

### Internal-Link Gaps & Orphan Tier 1/2 Pages (`audithelm_page_facts`)

| Target URL (Tier 1/2) | Inbound Links (`audithelm_page_facts`) | Gap / Orphan Status | Source Pages to Link From |
| --- | --- | --- | --- |
| `/<slug>` | `0` / `no data` | `orphan` / `under-linked` | `<product, pricing, or guide URLs>` |

---

## 6. New Page Backlog (SERP-Validated via `web-research-mcp`)

All new-page candidates must be validated via live SERP inspection (`web-research-mcp`) using the Weak-SERP Proxy (forums, thin local directories, outdated posts `>2` years old, generic aggregators). Never fabricate KD or search volume.

| Proposed URL / Slug | Target Cluster | Business Relevance (`>=60`) | Weak-SERP Signal (`web-research-mcp` URL) | Required SERP Format | Blueprint | Priority |
| --- | --- | --- | --- | --- | --- | --- |
| `/compare/<us>-vs-<them>` | `<us vs them>` | `90` | `<SERP evidence URL>` | Comparison table + verdict | `comparison` | P1 |
| `/services/<service>` | `<service keyword>` | `95` | `<SERP evidence URL>` | Service landing page | `landing-service` | P1 |
| `/guides/<topic>` | `<question query>` | `75` | `<SERP evidence URL>` | Direct-answer guide | `guide-aeo` | P2 |

### Unvalidated Candidates

New-page ideas without live SERP validation or without metrics go here, not in the SERP-validated table above. Move a row up only after it passes SERP validation and has a `Keyword Universe` row.

| Proposed URL / Slug | Target Cluster | Business Relevance | Reason Not Validated | Next Step | Date Added |
| --- | --- | --- | --- | --- | --- |
| `/<slug>` | `<cluster>` | `<0–100>` | `no SERP check yet` / `no metrics (Volume: no data)` | `<web-research-mcp SERP check / audithelm_keyword_metrics>` | YYYY-MM-DD |

---

## 7. Decision Log

| Date | Proposal / Skill | Decision / Change Summary | Outcome / Status |
| --- | --- | --- | --- |
| YYYY-MM-DD | `seo-direction` | Initial strategy baseline created from AuditHelm + `web-research-mcp` | Active |

> `growth-measure` appends `Calibration` rows in the form `Date | Calibration | <Type>: X/Y forecasts accurate | -`. `growth-propose` reads the latest row per `Type`.

---

## 8. Off-Site & AI Visibility

> If a source returns nothing, write `no data` and the tool name. AI citation note: **citations drift; compare over time** over a fixed prompt set.

### Referring Domains & Backlinks (`audithelm_dataforseo`)

| Domain | Role | Referring Domains | Backlinks | Snapshot Date | Tool |
| --- | --- | --- | --- | --- | --- |
| `<client domain>` | `client` | `<count>` / `no data` | `<count>` / `no data` | YYYY-MM-DD | `audithelm_dataforseo` |
| `<competitor domain>` | `competitor` | `<count>` / `no data` | `<count>` / `no data` | YYYY-MM-DD | `audithelm_dataforseo` |

### AI Mentions & AI Overview Citations (`audithelm_dataforseo`)

Note: **citations drift; compare over time** over a fixed prompt set.

| Signal | Prompt / Topic | Client Cited / Mentioned? | Cited Competitors / Domains | Snapshot Date | Tool |
| --- | --- | --- | --- | --- | --- |
| `AI Overview` / `LLM mention` | `<fixed prompt or query>` | `yes` / `no` / `no data` | `<domains>` / `no data` | YYYY-MM-DD | `audithelm_dataforseo` |

### AI Crawler Access (`robots.txt` / Indexation)

| Crawler / Rule | Status | Source Checked | Notes |
| --- | --- | --- | --- |
| `GPTBot` / `ClaudeBot` / `PerplexityBot` / `OAI-SearchBot` | `allowed` / `blocked` / `unset` / `no data` | `robots.txt` (`pal_fetch` / crawl) | `<CDN or bot-protection note if any>` |

### Owner-Action Off-Site Levers (`PLAYBOOKS.md`)

| Lever | Playbook Priority & Rationale | Target Channel / Asset | Proposed Action (`off-site`) |
| --- | --- | --- | --- |
| `<e.g., review-site presence / digital PR / GBP reviews>` | `<rationale from PLAYBOOKS.md>` | `<G2 / Reddit / GBP / industry press>` | `<candidate off-site proposal>` |

---

## Keyword Discovery Reference (for `seo-direction` Step 3; not part of `STRATEGY.md`)

**Keyword store (`.palsync/growth-keywords.json`):** Save every paid result to this file before you use it, so no result is bought twice. Format:

```json
{"version":1,"clientId":"..","location":"..",
 "calls":[{"tool":"..","mode":"..","input":"..","location":"..","date":"YYYY-MM-DD","cost":0,"rowCount":0}],
 "rows":[{"keyword":"..","source":"..","searchVolume":null,"keywordDifficulty":null,"cpc":null,"competition":null,"location":"..","rankPosition":null,"rankUrl":null,"competitor":null,"fetchedAt":".."}]}
```

- Merge rows by `keyword` + `location`; keep the newest values.
- The file is companion state. Never put it under `.palsync/cache/` (palsync ignores and may delete that folder). Tell the owner to commit it.

**Cost rule (read the keyword store before any paid call):**
- Skip an `audithelm_keyword_ideas` call when the same `mode` + `input` + `location` is in `calls` and is younger than 90 days.
- Skip an `audithelm_keyword_metrics` lookup for a keyword whose stored row is younger than 90 days.
- Only the owner can force a refresh (`refresh: true`).
- At most 12 `audithelm_keyword_ideas` calls on a first run, and 4 on a sprint refresh, unless the owner approves more. Before the calls, show the expected cost ($0.09 per `seeds`/`site` call; $0.012 + $0.00012 × `limit` per `competitor_ranked`/`gap` call; metrics $0.09 if any volume miss + $0.012 + $0.00012 × KD keywords).
- Call `audithelm_keyword_metrics` only for the short list (at most 200 keywords), batched to the max per call. Skip rows fetched inside the AuditHelm cache TTL (30 days; cache hits cost $0).
- **Spend cap:** If a call returns `spend_cap_client` or `spend_cap_workspace`, stop the paid calls, mark the remaining keywords `unvalidated`, and log it in `Decision Log`.

**Sprint refresh rule:** On a re-run, start from `.palsync/growth-keywords.json`. Make paid calls only for:
- (a) new seeds, new competitors, or new owner terms;
- (b) `audithelm_keyword_ideas` calls older than 90 days;
- (c) `target`/`mapped` rows older than 90 days.

Never make paid calls for `do-not-chase` rows. Report the calls skipped and the money saved, and log changes in `Decision Log`.

**Tool-missing branch:**
- If `audithelm_keyword_ideas` is not available or errors, build candidates from the other sources and state the coverage gap in `STRATEGY.md`.
- If `audithelm_keyword_metrics` is not available or errors, continue with `Volume`/`KD` = `no data`, set those rows to `unvalidated`, and tell the user.

