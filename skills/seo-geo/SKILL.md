---
name: seo-geo
description: "/seo-geo: AI-search readiness checks (robots.txt, llms.txt, answer blocks). Use when the owner asks whether AI search can crawl or cite the site. Not for page markup syntax (use palbuilder-seo)."
---

# seo-geo: AI-search readiness

Follow `../palbuilder-seo/references/seo-rules.md`. Do not edit site files or push.

1. Linked-site check: see `../palbuilder-seo/references/seo-rules.md` → `## Linked-site check (first step of every SEO skill)`; if unlinked, stop and tell the user to run `/audithelm-init`.
   Read `.palsync/seo-context.md` first.
2. Run `pal-growth seo agentic --dir . --json` (robots.txt AI crawlers, `llms.txt`, 404 handling).
3. Optional context: `audithelm_striking_distance` for the pages that matter most.
4. **robots.txt:** search/retrieval bots (`OAI-SearchBot`, `Claude-SearchBot`, `PerplexityBot`,
   `ChatGPT-User`, `Claude-User`) must be allowed for public pages. Training bots (`GPTBot`,
   `ClaudeBot`, `Google-Extended`, `CCBot`) are a separate policy: present allow vs block as an owner
   decision, never decide it silently. Each bot needs its own `User-agent` group, and a named group
   replaces the `*` group for that bot, so repeat the shared rules in it. `Google-Extended` does not
   affect Google Search, AI Overviews, or AI Mode. Google controls those with the generative AI
   setting in Search Console: ask the owner to confirm that the site is included there.
5. **`/llms.txt`:** propose one if absent: site name, one-line summary, and links to the key product,
   pricing, docs, and comparison pages, grounded in the brief. Google Search ignores this file: it
   neither helps nor harms there. Present it as optional for other AI services, never as a Google gain.
6. **Answer blocks:** for the top pages (from striking distance or the brief), check for a
   self-contained 40–80 word answer near the top that names the product and states the fact without
   surrounding context. Propose rewrites where missing. The reason is a clear answer for the reader:
   Google says that no special text format or markup is necessary for its AI features.
   Use question-shaped H2s over vague labels, and keep each section self-contained so a reader who sees only that block still gets a complete answer. Attribute statistics and claims to a named source.
7. **AI panel:** read the AuditHelm panel with `audithelm_ai_visibility` (`panelVersion` when you
   need one version; no `panel` key means the client has no panel). Report per engine
   (`run.panel.engines[]` with `engineState` `ok`, `failed`, `capped`, or `unsupported`): for each
   `results[]` row (`promptId`, `engine`, `state`, `brandNamed`, `brandCited`, `citedUrls[]`,
   `descriptionText`, `competitorsNamed[]`, `runAt`) report named, cited, and competitors named.
   Compare `descriptionText` with the brand facts sheet and flag any fact it gets wrong. An engine
   with `engineState: "unsupported"` prints `no data: engine not supported`. A `failed` or `capped`
   engine, and any result whose `state` is not `ok`, prints `no data: <engineState or state>`.
   Never compare results across panel versions. A manual panel run is a paid run (target at most
   $2 per client per month inside the workspace cap): paid-call cost: see `.agents/growth-templates/STRATEGY.template.md` → `Keyword Discovery Reference` (Cost rule); run it only
   after the owner approves; the monthly panel run needs no extra approval.
8. Present the proposals with the diff and rubric: see `../palbuilder-seo/references/seo-rules.md` → `## Rule 1: fix-forward diff gating` and `## Rule 2: 4-field recommendation rubric` (`FILE / ISSUE / PROPOSED DIFF / WHY`). Robots or
   llms changes need `seo agentic` before any push. Save to
   `.palsync/seo-reports/YYYY-MM-DD-seo-geo.md`.
