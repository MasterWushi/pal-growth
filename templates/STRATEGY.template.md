# SEO & Growth Strategy (`STRATEGY.md`)

- **Last Updated:** YYYY-MM-DD
- **Business Type:** `<from .palsync/growth-profile.json: businessType / salesMotion>`
- **Primary Conversion Goal:** `<from .palsync/growth-profile.json: primaryConversion>`
- **Telemetry Sources:** AuditHelm (`audithelm_striking_distance` GSC, `audithelm_crawl_pages`, `audithelm_dataforseo` monthly snapshots) + `web-research-mcp` (live SERP & competitor inspection)

> **AuditHelm Telemetry Limits:** AuditHelm provides GSC (`audithelm_striking_distance` full query list, `audithelm_triage` top 10 + totals), crawl inventory (`audithelm_crawl_pages`, per-URL facts `audithelm_page_facts`), and monthly DataForSEO snapshots (`audithelm_dataforseo`) (backlinks, referring domains, Maps pack, Lighthouse lab scores, `competitors_domain`, LLM mentions, tracked AI Overview citations, GBP info/reviews, spam scores). On-demand search volume and keyword difficulty come from `audithelm_keyword_metrics` (Google Ads volume at state/city level; `null` volume means no or low data, never 0; keyword difficulty is country-level; cached 30 days; per-client monthly spend cap). New keyword ideas with real volume come from `audithelm_keyword_ideas` (`mode`: `seeds`, `site`, `competitor_ranked`, or `gap` = keywords a competitor ranks for and the client does not); shortlist the ideas, then get KD from `audithelm_keyword_metrics`. Use `web-research-mcp` for live SERP validation and never fabricate KD or search volume.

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

| Keyword | Cluster | Source | Location | Volume | KD | Intent | Business Relevance | Mapped URL | Status | Fetched |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `<keyword>` | `<cluster>` | `ideas-seeds` | `<location>` | `<searchVolume>` / `no data` | `<keywordDifficulty>` / `no data` | `commercial` / `transactional` / `informational` / `navigational` | `<0–100>` | `/<slug>` / `—` | `target` | YYYY-MM-DD |

- **Allowed `Source` values:** `ideas-seeds`, `ideas-site`, `ideas-competitor`, `ideas-gap`, `gsc`, `service-area`, `autocomplete`, `paa`, `competitor`, `owner`.
- **Allowed `Status` values:** `target`, `unvalidated`, `do-not-chase`, `mapped` (already ranks on the mapped URL).

> **Note:** `Volume` and `KD` hold only values from `audithelm_keyword_ideas` / `audithelm_keyword_metrics`, or the literal `no data`. Never estimate them. `Volume` is `no data` when the tool returns `null` (never 0). `KD` is country-level. Raw rows and the paid-call history are in `.palsync/growth-keywords.json`. See the refresh rule in `seo-direction`.

### Cluster Summary

| Cluster | Total Volume | Median KD | Best Mapped URL | Tier | Action |
| --- | --- | --- | --- | --- | --- |
| `<cluster>` | `<sum of Volume rows>` / `no data` | `<median KD>` / `no data` | `/<slug>` | Tier 1 | `optimize existing` / `new page` / `do-not-chase` |

---

## 2. Do-Not-Chase (Disqualified Queries & Topics)

> **Hard Rule:** Any GSC query or candidate topic with **Business Relevance < 60/100** goes here regardless of impressions, clicks, or ranking position. Both `seo-*` skills and `growth-propose` must hard-filter out every entry in this table.

| Query / Topic | Current Impressions / Position (AuditHelm) | Business Relevance (0–100) | Disqualification Reason | Date Added |
| --- | --- | --- | --- | --- |
| `<example: free template pdf>` | `1,200 / pos 8.4` | `25` | Zero purchase intent; mismatches ICP | YYYY-MM-DD |

---

## 3. Competitor Landscape & Exploitable Gaps

> **Freshness Rule:** Every comparison page proposal (`blueprint: comparison`) requires a dated `.agents/competitors/<slug>.md` dossier `<90` days old with verified source URLs.

| Competitor | Dossier Path | Dossier Date | Freshness (`<90d`?) | AuditHelm Overlap (`competitors_domain`) | Exploitable Gap (`web-research-mcp` Verified) |
| --- | --- | --- | --- | --- | --- |
| `<Competitor Name>` | `.agents/competitors/<slug>.md` | YYYY-MM-DD | `FRESH (<90d)` / `STALE (>90d)` | `<overlap signal>` | `<weak SERP / missing feature / pricing gap>` |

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
