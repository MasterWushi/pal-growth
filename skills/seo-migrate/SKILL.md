---
name: seo-migrate
description: "/seo-migrate: guide a domain, platform, or URL move with a redirect map and 8-week watch. Use when the owner plans a site move. Not for normal SEO fixes (use growth-propose)."
---

# seo-migrate: site move (domain, platform, or URL change)

Follow `../palbuilder-seo/references/seo-rules.md`. Use this skill only when the owner
plans a move. Do not edit site files or push from this skill alone: redirect and routing
changes go through the normal proposal approval in `growth-propose`/`growth-execute`.

1. Linked-site check: see `../palbuilder-seo/references/seo-rules.md` → `## Linked-site check (first step of every SEO skill)`; if unlinked, stop and tell the user to run `/audithelm-init`. Read `.palsync/seo-context.md`. Ask the owner to confirm: the old
   origin, the new origin, the move date, and whether the content stays the same.
2. **Before the move — export the inventory.** Collect, on the old origin:
   - `audithelm_crawl_pages` (every crawled URL with its status and redirect target);
   - GSC top pages (`audithelm_striking_distance` grouped by page, or
     `audithelm_search_console` top pages);
   - backlink targets from `audithelm_backlinks` (`urlTo` values). This read is paid
     on a cache miss or with `refresh: true`: before any potentially billable call (a cache miss or `refresh: true`), show the owner the cost
     estimate (paid-call cost: see `.agents/growth-templates/STRATEGY.template.md` → `Keyword Discovery Reference` (Cost rule)) and run
     it only after approval. Record the actual cost in the `Decision Log`.
   Save the pre-move daily baseline for step 5: `audithelm_gsc_daily` for the 8 weeks
   before the move (save the raw rows under `.palsync/growth-data/`).
3. **Redirect map.** Write `.palsync/growth-worksheets/redirect-map.md` with one row per
   old URL: `Old URL | New URL | Type (301 or 308) | Source (crawl / GSC / backlinks)`.
   Each old URL maps to one final URL. No chains (a target must not redirect again) and
   no mass redirects to the home page. An old URL with no true equivalent gets a
   deliberate decision recorded in the map (closest matching page, or `gone`); never
   guess silently. PalBuilder `c.redirect` is a temporary redirect: use the 301 recipe in
   `../palbuilder-seo/references/crawler-files.md` → `Real 301 and 404 responses`. Show the map to the owner for approval before any routing edit.
4. **Launch checks.** On the test instance, check every map row with the redirect logic
   in `pal-growth seo reach` (one request per old path; stop when the 60-request run
   cap is hit and report the remainder as unchecked). Each row must land on its final
   URL in one hop with 301 or 308. Also check that the canonical, `og:url`, internal links, and
   sitemap on the new pages use only the new URLs. After launch, re-check the same rows against
   production. Tell the owner to submit the new sitemap in Search Console and, for a domain change
   only, to use the Change of Address tool there for each old property. Keep the redirects for at
   least 1 year, longer if possible. Then run the IndexNow submit for the new URLs:
   `pal-growth seo indexnow --urls <url,url>` (owner-approved external write; never a
   test-instance URL; needs `.palsync/indexnow.json`). Record the result in the map or
   report; on failure, stop and report the exact error.
5. **Watch period (8 weeks).** Each week, compare daily clicks from
   `audithelm_gsc_daily` against the pre-move baseline from step 2 (same-length window
   before the move). Write `no data: <reason>` for a missing window; never estimate.
   Write a proposal (via `growth-propose`) for each lost top page: a top page whose
   clicks fall materially below its baseline with no recovered equivalent URL.
6. Write the run to `.palsync/seo-reports/YYYY-MM-DD-seo-migrate.md`: move type, old
   and new origins, map row count, launch-check result, IndexNow result, and the weekly
   comparison summary. Keep the redirect map in `.palsync/growth-worksheets/` so a
   later run can re-check it.

Do not build or run a bot-log parser. PalBuilder gives no server or CDN access logs to
pal-growth today; that work is deferred until the owner has a log export with user
agent, path, status, and time; until then it stays deferred.
