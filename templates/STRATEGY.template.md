# SEO & Growth Strategy (`STRATEGY.md`)

- **Last Updated:** YYYY-MM-DD
- **Marketing Revision:** `<git hash of .agents/product-marketing.md at this run, or "no git">`
- **Profile confirmedAt:** YYYY-MM-DD (from `.palsync/growth-profile.json`)
- **Business Type:** `<from .palsync/growth-profile.json: businessType / salesMotion>`
- **Primary Conversion Goal:** `<from .palsync/growth-profile.json: primaryConversion>`
- **Telemetry Sources:** AuditHelm (`audithelm_striking_distance` GSC, `audithelm_crawl_pages`, `audithelm_page_facts`, `audithelm_dataforseo` monthly snapshots) + live web search (live SERP & competitor inspection)
- **GSC Row Counts:** `<queries> queries / <pages> pages / <pairs> query-page pairs (capped at 25/25/100)` / `no data`

> **AuditHelm Telemetry Limits:** AuditHelm provides GSC (`audithelm_striking_distance` at most 25 top queries, 25 top pages, and 100 query/page pairs per period; not a full list; `audithelm_triage` top 10 + totals), audit findings and rule results (`audithelm_triage`: active findings only; `results[]` hides `healthy`/`not_applicable`; join by `reqId`; up to 5000 rows, no size guard) plus rule text (`audithelm_requirements`, cap 300), crawl inventory (`audithelm_crawl_pages`, per-URL facts `audithelm_page_facts`), and monthly DataForSEO snapshots (`audithelm_dataforseo`) (backlinks, referring domains, Maps pack, Lighthouse lab scores, `competitors_domain`, LLM mentions, tracked AI Overview citations, GBP info/reviews, spam scores). On-demand search volume and keyword difficulty come from `audithelm_keyword_metrics` (Google Ads volume at state/city level; `null` volume means no or low data, never 0; keyword difficulty is country-level; cached 30 days; per-client monthly spend cap). New keyword ideas with real volume come from `audithelm_keyword_ideas` (`mode`: `seeds`, `site`, `competitor_ranked`, or `gap` = keywords a competitor ranks for and the client does not); shortlist the ideas, then get KD from `audithelm_keyword_metrics`. Use live web search for live SERP validation and never fabricate KD, search volume, or AI metrics. Never sum capped `audithelm_striking_distance` rows (or `gsc-<period.end>.json` snapshots) into a site total; site totals for the current period come from `audithelm_triage` -> `searchConsole`; for a prior period with no saved snapshot, use `audithelm_search_console` (`window: "prior"`, or `"all"`).

---

## North Star

All work must raise search clicks or conversions from those clicks.

- **Target:** `<e.g., 1,200 GSC clicks and 40 search leads per 28 days by YYYY-MM-DD>`

| Period | GSC Clicks | Search Leads | Conversion Rate | Source | Date |
| --- | --- | --- | --- | --- | --- |
| `<YYYY-MM-DD to YYYY-MM-DD>` | `<clicks>` / `no data` | `<owner-reported search leads>` / `no data: conversions (owner did not report search leads)` | `<search leads ÷ GSC clicks>` / `no data` | `audithelm_triage` clicks + owner | YYYY-MM-DD |

> **Fill rule:** `seo-direction` fills this table on each run from `audithelm_triage` -> `searchConsole.clicks` and its `periodStart`..`periodEnd`, and asks the owner once for search-lead counts for those exact dates (and for the pre-publish baseline period when it is missing). Site totals: see `AuditHelm Telemetry Limits`. Write `no data` for clicks when there is no total, and for the rate when clicks are 0 (undefined). `growth-measure` adds one row per measured run. Search leads are owner-reported leads whose "How did you hear about us?" answer is a search source (Google, search, AI assistant). Never estimate conversions. When the first-party analytics source is configured, it replaces the owner count.

---

## 1. Site Template Map & 80/20 Tiers

Group crawled URLs (`audithelm_crawl_pages`) by PalBuilder template/archetype and assign 80/20 priority tiers. **Tiers come from `PLAYBOOKS.md -> <playbook> -> Tier 1 pages`.**
- **Tier 1 (Max 5–10 Money Pages):** Highest revenue/conversion impact per `PLAYBOOKS.md`; receives full SEO + Copy + `/impeccable layout` + steering + `polish`.
- **Tier 2 (Supporting Pages):** Secondary commercial, workflow, or supporting pages; receives SEO + Copy + `/impeccable normalize` + `polish`.
- **Tier 3 (Long-Tail & Guides/Blog):** Informational and AEO pages; inherits template fixes only via an APPROVED `tech-seo`/`template-update` proposal run by `growth-execute` (its Pass A invokes `seo-autofix`).

> Replace the example rows below with the site's actual templates/URLs matching `.agents/growth-templates/PLAYBOOKS.md` -> `<playbook>`:

| Playbook Example | Template / Archetype | Blueprint (`BLUEPRINTS.md`) | URL Pattern | Page Count | Assigned Tier | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `b2b-saas` | Homepage / Product | `landing-service` | `/`, `/product/*` | 0 | Tier 1 | Core positioning + primary CTA |
| `b2b-saas` | Pricing | `pricing` | `/pricing` | 0 | Tier 1 | Visible starting price, cost drivers, 3 tiers |
| `b2b-saas` | Comparison / Alternatives | `comparison`, `alternatives` | `/compare/*`, `/alternatives/*` | 0 | Tier 1 | BOFU sales pages; requires `<90d` dossier (see `Source Order & Freshness Rule`); link from product & pricing |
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

| Cluster | Total Volume | Median KD | Best Mapped URL | Tier | Winnability (1-5; Ref. Domains / SERP) | Action |
| --- | --- | --- | --- | --- | --- | --- |
| `<cluster>` | `<sum of Volume rows>` / `no data` | `<median KD>` / `no data` | `/<slug>` | Tier 1 | `<1-5; ref domains vs top competitor; SERP proxy>` | `optimize existing` / `new page` / `new page (BOFU low/no-data target)` / `do-not-chase` |

> A `BOFU` cluster with low or `no data` volume can still be a target; mark it in `Action`. Record `Winnability: 1-5` per cluster; it sets proposal `Confidence` for keyword work.

## Keyword Map

Each indexable target page gets **1 primary keyword** and at most **1 secondary keyword** from its cluster in `## Keyword Universe`. One keyword is the target of one page only (main cannibalization rule). Broad, hard keywords go to hub or home pages; specific, easier keywords get their own pages. Close variants, synonyms, and questions are subtopics, not targets.

| URL | Primary Keyword | Secondary Keyword | Intent | Page Type | Volume/mo | KD | Current Position | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `/<slug>` | `<primary keyword>` | `<secondary keyword or —>` | `informational` / `commercial` / `transactional` / `navigational` / `local` / `mixed` | `<blueprint or template>` | `<vol>` / `no data` | `<kd>` / `no data` | `<pos>` / `—` | `create` / `optimize` / `no action` |

---

## 2. Do-Not-Chase (Disqualified Queries & Topics)

> **Hard Rule:** Any GSC query or candidate topic with **Business Relevance < 60/100** goes here regardless of impressions, clicks, or ranking position. Both `seo-*` skills and `growth-propose` must hard-filter out every entry in this table.

| Query / Topic | Current Impressions / Position (AuditHelm) | Business Relevance (0–100) | Disqualification Reason | Date Added |
| --- | --- | --- | --- | --- |
| `<example: free template pdf>` | `1,200 / pos 8.4` | `25` | Zero purchase intent; mismatches ICP | YYYY-MM-DD |

---

## 3. Competitor Landscape & Exploitable Gaps

> **Source Order & Freshness Rule:** Source competitors in order: (1) owner-named competitors from sales calls and lost deals (`b2b-saas` / `professional-services`), (2) `competitors_domain` overlap (`audithelm_dataforseo`), (3) live SERP overlap (live web search). Every comparison or alternatives proposal (`comparison` / `alternatives`) requires a dated `.agents/competitors/<slug>.md` dossier `<90` days old with verified source URLs. If a required dossier is missing or stale (`>=90` days), STOP and refresh it via `competitor-profiling` + live web search before generating, editing, drafting, or executing comparison or alternatives copy.

| Competitor | Source | Dossier Path | Dossier Date | Freshness (`<90d`?) | AuditHelm Overlap (`competitors_domain`) | Exploitable Gap (verified by live web search) |
| --- | --- | --- | --- | --- | --- | --- |
| `<Competitor Name>` | `sales-calls` / `competitors_domain` / `serp` | `.agents/competitors/<slug>.md` | YYYY-MM-DD | `FRESH (<90d)` / `STALE (>=90d)` | `<overlap signal>` | `<weak SERP / missing feature / pricing gap>` |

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

Track competing URLs targeting the same intent and assign one deterministic resolution, in the reference order below: `Merge + 301 redirect`, `Differentiate`, `Canonical tag`, or `noindex`.

| Competing URLs | Shared Query / Intent | Resolution Type | Target Canonical / Winner | Internal Link Updates Required |
| --- | --- | --- | --- | --- |
| `/url-a` vs `/url-b` | `<query>` | `Merge + 301 redirect` / `Differentiate` / `Canonical tag` / `noindex` | `/winner` | `<source pages -> /winner>` |

### Internal-Link Gaps & Orphan Tier 1/2 Pages (`audithelm_page_facts`)

| Target URL (Tier 1/2) | Inbound Links (`audithelm_page_facts`) | Gap / Orphan Status | Source Pages to Link From |
| --- | --- | --- | --- |
| `/<slug>` | `0` / `no data` | `orphan` / `under-linked` | `<product, pricing, or guide URLs>` |

## Hubs

Each spoke links to its hub and the hub links to each spoke. Tier 1 and Tier 2 pages stay at most 2 clicks from the home page (`audithelm_crawl_pages` or `audithelm_page_facts` crawl depth, else check menus and links). Use varied link text for links to the same page (exact, partial, descriptive).

| Hub URL | Primary Keyword | Spoke URLs | Hub -> Spoke Links | Spoke -> Hub Links | Max Click Depth | Anchor Text Variants |
| --- | --- | --- | --- | --- | --- | --- |
| `/<hub-slug>` | `<broad hub keyword>` | `/<spoke-1>, /<spoke-2>` | `<yes/missing>` | `<yes/missing>` | `<1-2>` | `<exact, partial, descriptive>` |

---

## 6. New Page Backlog (SERP-Validated via live web search)

All new-page candidates must be validated via live SERP inspection (live web search) using the Weak-SERP Proxy (forums, thin local directories, outdated posts `>2` years old, generic aggregators). Never fabricate KD or search volume.

| Proposed URL / Slug | Target Cluster | Business Relevance (`>=60`) | Weak-SERP Signal (live web search URL) | Required SERP Format | Blueprint | Priority |
| --- | --- | --- | --- | --- | --- | --- |
| `/compare/<us>-vs-<them>` | `<us vs them>` | `90` | `<SERP evidence URL>` | Comparison table + verdict | `comparison` | P1 |
| `/services/<service>` | `<service keyword>` | `95` | `<SERP evidence URL>` | Service landing page | `landing-service` | P1 |
| `/guides/<topic>` | `<question query>` | `75` | `<SERP evidence URL>` | Direct-answer guide | `guide-aeo` | P2 |

### Unvalidated Candidates

New-page ideas without live SERP validation or without metrics go here, not in the SERP-validated table above. Move a row up only after it passes SERP validation and has a `Keyword Universe` row.

| Proposed URL / Slug | Target Cluster | Business Relevance | Reason Not Validated | Next Step | Date Added |
| --- | --- | --- | --- | --- | --- |
| `/<slug>` | `<cluster>` | `<0–100>` | `no SERP check yet` / `no metrics (Volume: no data)` | `<live web search SERP check / audithelm_keyword_metrics>` | YYYY-MM-DD |

---

## 7. Decision Log

| Date | Proposal / Skill | Decision / Change Summary | Outcome / Status |
| --- | --- | --- | --- |
| YYYY-MM-DD | `seo-direction` | Initial strategy baseline created from AuditHelm + live web search | Active |

> `growth-measure` appends `Calibration` rows in the form `Date | Calibration | <Type>: X/Y forecasts accurate | -`, which stay as human-readable history. The counts themselves now come from the `growth_calibration` tool (CLI fallback: `pal-growth proposals calibration --json`), which recalculates X/Y from the raw `Forecast Accurate` label (`yes`/`no`; `n/a` is not counted) on each MEASURED proposal. When no proposal of a Type has that label yet, the tool falls back to the latest `Calibration` row for that Type (`source: "decision-log"`). `growth-propose` uses the tool's `adjust` value; it never counts rows by hand.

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
 "rows":[{"keyword":"..","source":"..","searchVolume":null,"keywordDifficulty":null,"cpc":null,"competition":null,"location":"..","rankPosition":null,"rankUrl":null,"competitor":null,"targetUrl":null,"role":null,"status":null,"error":null,"fetchedAt":".."}]}
```

- Merge rows by `keyword` + `location`; keep the newest values. `role` is `"primary"`, `"secondary"`, or `"subtopic"` (with `targetUrl` set when mapped). `status` is `"blocked"` with `error` text when a single-keyword retry fails.
- The file is companion state. Never put it under `.palsync/cache/` (palsync ignores and may delete that folder). Tell the owner to commit it.

**Cost rule (all paid calls; read the keyword store before any paid call):**
- Skip an `audithelm_keyword_ideas` call when the same `mode` + `input` + `location` is in `calls` and is younger than 90 days.
- Skip an `audithelm_keyword_metrics` lookup for a keyword whose stored row has a successful metrics result (volume or `null` volume, and KD fields) younger than 90 days. A row saved only from `audithelm_keyword_ideas` (no KD) or a row with `status: "blocked"` from an earlier run does not count as fresh. Skip a `blocked` row only inside the same run.
- Only the owner can force a refresh (`refresh: true`).
- At most 12 `audithelm_keyword_ideas` calls on a first run, and 4 on a sprint refresh, unless the owner approves more. Estimate cost **per call** (not per keyword) from the last comparable **paid** calls in the store's `calls[]` array (ignore $0 cache hits). If there are none (first setup), use the per-call rate that AuditHelm documents or returns, and state that source. Then add a **50% buffer**, show the expected cost before the calls, and get owner approval when the skill requires it. Write the real cost afterward in `## 7. Decision Log` (report the actual cost after the run).
- Call `audithelm_keyword_metrics` only for the short list (at most 200 keywords), sending **3-5 keywords per call**. When a call fails, try each keyword of that call alone once. A keyword that fails alone gets `status: blocked` and the error text in the store; do not try it again in the same run. Skip rows fetched inside the AuditHelm cache TTL (30 days; cache hits cost $0).
- **Spend cap:** If a call returns `spend_cap_client` or `spend_cap_workspace`, stop the paid calls, mark the remaining keywords `unvalidated`, and log it in `Decision Log`.

**Sprint refresh rule:** On a re-run, start from `.palsync/growth-keywords.json`. Make paid calls only for:
- (a) new seeds, new competitors, or new owner terms;
- (b) `audithelm_keyword_ideas` calls older than 90 days;
- (c) `target`/`mapped` rows older than 90 days.

Never make paid calls for `do-not-chase` rows. Report the calls skipped and the money saved, and log changes in `Decision Log`.

**Tool-missing / fallback branches:**
- If `audithelm_keyword_ideas` mode `site` returns `unknown_action`, record it in `Decision Log` / `STRATEGY.md` and use `seeds` mode with the site's top pages and services. Do not stop.
- If `audithelm_keyword_ideas` is not available or errors, build candidates from the other sources and state the coverage gap in `STRATEGY.md`.
- If `audithelm_keyword_metrics` is not available or errors, continue with `Volume`/`KD` = `no data`, set those rows to `unvalidated`, and tell the user.

---

## SEO Targeting Reference (for `seo-direction` and `growth-propose`; not part of `STRATEGY.md`)

1. **Keyword Map & Placement Rules:**
   - Each indexable target page gets **1 primary keyword** and at most **1 secondary keyword**.
   - Secondary keyword test: must have the same search intent and parent topic as the primary. **Default test:** the two keywords share **3 or more** of the top-10 Google results; if not, the secondary needs its own page or goes to the backlog.
   - Close variants, synonyms, and questions are **subtopics**, not targets (handled in headings and copy via the content brief).
   - A keyword is the target of **one page only** (main cannibalization prevention rule).
   - Placement: primary keyword in title, `H1`, URL (new pages only; never change a live URL only for a keyword), and first paragraph. Secondary keyword in title or meta description and one subheading.
   - Broad, hard keywords go to hub or home pages; specific, easier keywords get their own pages.

2. **Live-SERP Search Intent & Rubric:**
   - Read the live top-10 Google results with live web search for every shortlisted keyword (never guess).
   - Record the **3 C's**: content type (blog post, product page, category page, tool, video), format (list, how-to, comparison, review), and angle (e.g., "free", "for small business", "2026").
   - Intent label: `informational`, `commercial`, `transactional`, `navigational`, `local`. Dominant intent = the type of **6 or more of the top 10 (default)**; otherwise label `mixed` and name the two types.
   - Re-check intent every **90 days** in the sprint refresh. A keyword whose results do not match any page type the site can make goes to `## 2. Do-Not-Chase` with reason `intent mismatch`.

   | Dominant Intent | Allowed Page Types (`BLUEPRINTS.md`) | Notes |
   | --- | --- | --- |
   | `transactional` / `commercial` | `landing-service`, `pricing`, `comparison`, `alternatives` | Also `integration` / `use-case` when commercial/workflow match |
   | `informational` | `guide-aeo` | Direct answer + internal links to Tier 1/2 pages |
   | `local` | `landing-service` | Requires local proof and geo relevance |
   | `navigational` (other brand) | Skip unless `comparison` / `alternatives` | Own brand queries stay on homepage/product |

3. **Winnability (Defaults):**
   - Site strength: backlink totals from `audithelm_dataforseo` (referring domains; returns totals only, not a list of sites).
   - **Default KD bands:** weak site (few referring domains) -> KD `0-20` first, `20-40` second, above `40` only with a weak result page. (Defaults; the skill may adjust with a stated reason.)
   - **Weak result page signals (live top 10):** forum or user posts in the top 10, old content (`2+` years), pages that do not match intent, few results with the keyword in the title, small or unknown sites.
   - Record `Winnability: 1-5` per cluster in `### Cluster Summary`; it sets proposal `Confidence` for keyword work.

4. **Cannibalization Detection, Confirmation & Fixes:**
   - **Detection:**
     1. Map conflicts: two URLs with the same primary or secondary keyword.
     2. GSC data: `audithelm_striking_distance` gives only the latest 28-day period (no date options; at most 100 query/page pairs; state this limit). Call with `{"minImpressions":0,"minPos":0,"maxPos":100}` and save each pull to `.palsync/growth-data/gsc-<period.end>.json`. Flag a non-brand query where **2 or more URLs** each have more than **10% of the query impressions (default)** in that period.
     3. Flip: a top URL for the query that differs between two saved `gsc-<period.end>.json` snapshots. Use it only when both snapshots have query/page rows for that same query. With fewer than 2 snapshots, or when the query is missing from one snapshot (capped rows), write `flip: not enough history` and do not use a flip as evidence.
   - **Confirm harmful before acting:**
     - **Harmful:** pages serve the same intent, and the top URL flips or the wrong page ranks.
     - **Not harmful:** different intent (e.g. "learn" vs "buy"), brand queries, or two of our pages in the top 10 with stable positions. Record `not cannibalization: <reason>` and do nothing.
     - Check the declared canonical of each page (from `audithelm_crawl_pages`, or a live fetch of the page `<link rel="canonical">`; Google may already treat one as a copy). Low clicks alone is not proof.
   - **Fixes (choose in this order, one per conflict):**

   | Fix | Use when |
   | --- | --- |
   | Merge + 301 redirect | Same intent, one page is weaker. Move the unique content into the stronger page (more clicks, then more links). Redirect the weaker URL. |
   | Differentiate | Both pages must stay. Change the weaker page title, `H1`, and first paragraph to its own keyword and intent. Link the two pages to each other. |
   | Canonical tag | Only for near-copy pages that must stay (parameters, print copies). |
   | `noindex` | Last option, for a page that must stay and the other fixes do not work. |

   - With every fix, change internal links that use the target keyword as link text to point to the winner page. Do not remove all mentions of the keyword from the losing page (it can lose other rankings).
   - Each fix is one proposal (`tech-seo` for redirect/canonical/noindex, `tier2-page-refresh` for differentiate) with `Goal Metric: clicks`. Put both URLs and the shared query in `Target URL / Slug` and `Success Metric`, and save the baseline clicks of both URLs for that query. Judge the verdict on the **combined** clicks of both URLs for the query. Report the winner page clicks separately.

5. **Hub & Cluster Rules:**
   - `## Hubs` lists each hub page, its spoke pages, and the links between them.
   - Each spoke links to its hub and the hub links to each spoke.
   - Tier 1 and Tier 2 pages are at most **2 clicks** from the home page (crawl depth from `audithelm_crawl_pages` or `audithelm_page_facts` when it has it; otherwise check menus and links).
   - Use different link text for links to the same page (exact, partial, descriptive).

6. **SEO Proposal Scopes (`growth-propose`: `snippets`, `decay`, `cannibalization`, `links`):**
   - **GSC history & small-data rule:** `audithelm_striking_distance` gives only the latest 28-day period and has no date options (capped at 25 top queries, 25 top pages, and 100 query/page pairs per period). Save each wide pull (`maxPos:100`) to `.palsync/growth-data/gsc-<period.end>.json`; history reads only these wide files. Save a filtered pull to a separate file (for example `gsc-<period.end>-pos1-7.json`) and never use it as history. Comparisons use saved snapshots and never span late 2025 (`&num=100` change). When a needed snapshot does not exist or the page/query is missing from one snapshot, write `skipped: not enough history` and do not propose. When the data is too small, say so and write no proposal.
   - **Order of work for sites with little data:** When the site total clicks (`audithelm_triage.searchConsole.clicks`, latest 28-day period; see `AuditHelm Telemetry Limits` for site totals) are fewer than 100 (default), `growth-propose` sorts by this priority group first, then by `Score` inside each group, and says why. If the total is missing, write `site clicks unknown` and use the normal order. Groups: (1) commercial pages that match search intent, with briefs, (2) `links`, (3) `snippets` and `decay` (snippet and decay work needs click data to give results).
   - **`snippets` (title and meta description rewrites, positions 1–7; the `growth-propose` striking-distance pass covers 8–20):**
     - Call `audithelm_striking_distance` with `{"minImpressions":0,"minPos":0,"maxPos":7}` (25/25/100 cap; state the limit) and save to `.palsync/growth-data/gsc-<period.end>-pos1-7.json` (never overwrite the wide history file). Apply `Do-Not-Chase`.
     - Default filter: 20 or more impressions in the 28-day period (about 50 in 90 days), position 1–7, and CTR below the site's own median for that position band (if too few rows exist or none qualify, say so and write no proposal).
     - Propose `tier1-page-optimize` or `tier2-page-refresh` with Pass A only (title and meta; `Page review: Not needed: title and meta change only`, `Pass B: N/A (title and meta only)`, `Pass C: none (title and meta only)`, no `Brief: required`), `Goal Metric: clicks`. Keep the primary keyword in the title. Note that Google rewrites many titles, so measure clicks, not the title shown.
   - **`decay` (pages that lost clicks):**
     - Call `audithelm_striking_distance` with `{"minImpressions":0,"minPos":0,"maxPos":100}` (25/25/100 cap) and save to `.palsync/growth-data/gsc-<period.end>.json`. Compare the latest period with the previous saved snapshot at least 28 days older. Compare with the same period last year only when a snapshot from that time exists; otherwise skip that comparison. If fewer than 2 snapshots exist or the page/query is missing from one snapshot, write `skipped: not enough history` and do not propose.
     - Use page clicks only from the **top pages** rows (page totals) (see `AuditHelm Telemetry Limits`). A page that is not in the top pages rows of both snapshots gets `skipped: no comparable page total`. Query/page pairs can only help explain the cause.
     - Default flag: a page lost 30% or more clicks and at least 20 clicks. Find the cause before proposing: rank drop, fewer searches (volume), lower CTR at the same rank (AI answer or new SERP features via live web search), or cannibalization (section 4 above).
     - Propose `tier2-page-refresh` with a new brief (`Brief: required` per `BLUEPRINTS.md -> ## Content Brief`), or the cannibalization fix per section 4. AuditHelm `search-traffic-drop` findings go to this scope.
   - **`cannibalization`:** Run the detection, confirm, and fix steps of section 4 above. Write one proposal per confirmed conflict.
   - **`links` (link building, off-site):**
     - `audithelm_dataforseo` gives backlink totals only (do not claim per-link data from it; never fabricate links). Find link targets with `audithelm_keyword_ideas` (`competitor_ranked`, `gap` — reading saved rows in `.palsync/growth-keywords.json` first per `Keyword Discovery Reference`) to see which competitor pages win, then live web search to find the sites that list or mention them, guided by per-business-type link targets in `PLAYBOOKS.md`.
     - Target types: review and comparison sites for the category, directories that searchers use, partner and integration pages, pages that name the brand without a link, journalist requests, list articles ("best X for Y"), and a free tool or data page that others link to (that one is a `new-page` proposal).
     - Write one `off-site` proposal per target type with a **prospect list** (at most 10: site, URL, why it fits, the ask) and `Owner steps:`. Set `Goal Metric: clicks` with `Leads to:` (links raise rank on the target page, which raises clicks) and name the target page.
     - Never propose paid links, link swaps, or link networks (Google spam policies).

