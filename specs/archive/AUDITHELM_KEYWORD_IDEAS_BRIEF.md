# Brief — AuditHelm on-demand keyword ideas

Audience: the agent that builds AuditHelm keyword features in `/home/wushi/Projects/PalBuilder/Audithelm-V1` and exposes them through `palsync` MCP. This is a follow-on to `GOAL.md` (keyword metrics). Reuse its cache, spend caps, location logic, ledger, and row fields.

Status: proposed by the `pal-growth` owner. `pal-growth` specs 04–15 depend on the fixed contract below.

## Outcome

SEO agents can ask AuditHelm for **new** keyword ideas for a client, with real Google search volume, from four sources: seed keywords, a site's keywords, a competitor's ranked keywords, and the gap between a competitor and the client. Agents use the ideas to find the best keywords for a site. They then call `audithelm_keyword_metrics` for difficulty on a short list only.

## Fixed contract

- Web-service action `getKeywordIdeas`; MCP tool `audithelm_keyword_ideas`, listed next to `audithelm_keyword_metrics`. CLI equivalent under `palsync audithelm ... --json` if the other tools have one.
- Input:
  - `clientId` (required)
  - `mode` (required): `seeds` | `site` | `competitor_ranked` | `gap`
  - `seeds` (array, 1–20; `seeds` mode only)
  - `domain` (`site` and `competitor_ranked` modes; `site` defaults to the client's domain)
  - `competitorDomain` (`gap` mode; returns keywords where the competitor ranks and the client does not)
  - `location` (optional, same rules as `audithelm_keyword_metrics`), `language` (default `en`)
  - `limit` (default 200, max 1,000), `minVolume` (optional), `refresh` (default false)
- Endpoints (DataForSEO):
  - `seeds` → Google Ads `keywords_data/google_ads/keywords_for_keywords/live`
  - `site` → Google Ads `keywords_data/google_ads/keywords_for_site/live`
  - `competitor_ranked` → Labs `dataforseo_labs/google/ranked_keywords/live`
  - `gap` → Labs `dataforseo_labs/google/domain_intersection/live` with `target1` = competitor, `target2` = client, `intersections: false`
- Row fields: the same fields as `audithelm_keyword_metrics` rows (`keyword`, `searchVolume`, `monthlySearches`, `cpc`, `competition`, `location`, `locationCode`, `fetchedAt`, `fromCache`), plus `source` (the mode), `seedKeyword` (when the provider gives it), `domain`, `rankPosition` and `rankUrl` (Labs modes: the ranked domain's position and URL). `keywordDifficulty` is `null` unless the provider returns it at no extra cost.
- Response: `rows`, `cost`, `mode`, `location`, `locationCode`, `language`, `truncated` (true when `limit` cut the list).
- Error codes: the `audithelm_keyword_metrics` codes, plus `bad_mode`, `bad_domain`, `seed_cap` (more than 20 seeds).

## Constraints

- Null volume stays null; never 0 or an estimate.
- Google Ads modes use the client's state/city location when the endpoint supports it. Labs modes use the client's country. Every row shows the location used.
- Cache for 30 days, keyed by mode, input, location, and language. Also write each row's volume into the `audithelm_keyword_metrics` cache, so a later metrics call for the same keyword and location reuses it.
- Spend counts toward the per-client monthly cap and the workspace DataForSEO cap. The owner may raise `keywordMetricsMonthlyCapUsd`; ideas calls cost more than metrics calls.
- Google Ads Live allows 12 requests per minute per account. Queue or return a clear error; never fail silently.
- Credentials stay on the server. The tool is read-only for the agent.
- Filter out keywords that Google Ads policy blocks; one blocked keyword can void a whole Google Ads batch.

## Acceptance checks (client 5, Major League Coatings, Utah)

1. **Seeds:** `mode: seeds`, seeds `["garage floor coating", "polished concrete"]` → at least 20 rows, each with `source: seeds`, volume or explicit null, and location `Utah,United States` (or the closest level the endpoint supports, shown in the row).
2. **Site:** `mode: site` with no `domain` → rows for the client's own domain.
3. **Competitor ranked:** `mode: competitor_ranked` with one competitor domain from `/home/wushi/PalBuilder/Major-League-Coatings/.agents/competitors/` → rows with `rankPosition` and `rankUrl`.
4. **Gap:** `mode: gap` with the same competitor → rows the competitor ranks for and the client does not.
5. **Cache:** a repeat of check 1 returns `fromCache: true` and `cost: 0`. A following `audithelm_keyword_metrics` call for 3 of those keywords and the same location costs 0 for volume.
6. **Errors:** 21 seeds → `seed_cap`; `mode: foo` → `bad_mode`; caps → `spend_cap_client` / `spend_cap_workspace` with no provider call.
7. **Docs:** agent rules no longer say AuditHelm cannot suggest keywords.

## Verify before you build

- Price per task of `keywords_for_keywords` and `keywords_for_site` (Google Ads). The `GOAL.md` price for Google Ads search volume Live is $0.09 per task. Labs live is $0.012 per task + $0.00012 per item (https://dataforseo.com/pricing/dataforseo-labs/dataforseo-google-api).
- Whether `keywords_for_keywords` and `keywords_for_site` accept state/city locations (not confirmed in the docs read on 2026-12-05).
- Docs: http://docs.dataforseo.com/v3/keywords_data/google_ads/keywords_for_keywords/live, http://docs.dataforseo.com/v3/keywords_data/google_ads/keywords_for_site/live, https://dataforseo.com/help-center/uncover-keyword-gaps-with-dataforseo-api
