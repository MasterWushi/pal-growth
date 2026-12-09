# Spec 50: seo-migrate Skill for Site Moves

```yaml
id: "50-seo-migrate"
status: "pending"
depends_on:
  - "49-ai-visibility-panel"
estimated_steps: 6
target_files:
  - "skills/seo-migrate/SKILL.md"
  - "bin/install.sh"
  - "test/installScript.test.js"
  - "MASTER_PLAN.md"
  - "AGENTS.md"
  - "README.md"
  - "specs/26-v3-verification.md"
```

Read `specs/COMMON_V4.md` first.

## Goal

Guide a domain, platform, or URL move (G1.16, G1.17). Optional: build it when a client plans a move. It does not block specs 43-49.

## Required changes

1. **`skills/seo-migrate/SKILL.md`:** before the move, export the URL inventory (`audithelm_crawl_pages`, GSC top pages, backlink targets from `audithelm_backlinks`) to a redirect map in `.palsync/growth-worksheets/redirect-map.md`. Each old URL maps to one final URL with a 301 or 308; no chains and no mass redirects to the home page.
2. **Launch checks:** on the test instance, check every map row with `pal-growth seo reach` redirect logic (spec 45). After launch, check the production map, submit the new sitemap, and run the IndexNow submit (spec 46) for the new URLs.
3. **Watch period:** compare daily clicks for 8 weeks (`audithelm_gsc_daily`, spec 48) against the pre-move baseline. Write a proposal for each lost top page.
4. **Install and lists:** add the skill to `bin/install.sh`, `test/installScript.test.js`, spec 26 `SKILLS` (and change the skill count in spec 26 section 1 from 15 to 16), `README.md`, `MASTER_PLAN.md`, and `AGENTS.md`.

## Deferred, not in this chain: bot-log parser (Q3)

Do not build a log parser now. PalBuilder gives no server or CDN access logs to pal-growth today. Start condition: the owner has a log export (CDN or server) with user agent, path, status, and time, and records its format here. Then add a new spec for `pal-growth seo botlog --file <log>` (top bot paths, 4xx/5xx by bot, and AI crawler hits).

## Signs of Success

```bash
set -euo pipefail
head -4 skills/seo-migrate/SKILL.md | grep -q "^name: seo-migrate$"
for f in bin/install.sh test/installScript.test.js README.md AGENTS.md MASTER_PLAN.md specs/26-v3-verification.md; do grep -q "seo-migrate" "$f"; done
grep -q "ls skills | wc -l)\" -eq 16" specs/26-v3-verification.md
grep -q "redirect-map" skills/seo-migrate/SKILL.md
npm test
```

Then run the full spec 26 script. It must print `SPEC 26 PASSED`.
