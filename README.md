# pal-growth

`pal-growth` is a step-by-step SEO and growth workflow for a `palsync` PalBuilder site. It helps a site owner get more search clicks and turn those clicks into enquiries or sales, and nobody builds a change until the owner approves it. It installs into a `palsync` workspace without modifying or forking `palsync` (baseline `v0.30.0`), and also ships the `pal-growth-mcp` server (`pal_seo_audit`, `pal_seo_check`, `pal_seo_reach`, `pal_seo_depth`, and the `audithelm_*` tools moved out of `palsync`, plus the new read-only `growth_proposals_validate` / `growth_can_execute` / `growth_profile_stamp` / `growth_measure_due` / `growth_calibration` proposal checks and the `growth_measure_band` measurement verdict band) and the `pal-growth` CLI (`seo`, `seo-audit`, `audithelm` moved out of `palsync`, plus the new `proposals` validator).

## Goal

All work must raise search **clicks** or **conversions** from those clicks. Until a first-party analytics source is configured, read clicks from the AuditHelm Search Console site total (never a sum of the capped rows) and conversions from the search leads the owner reports for the same period ("How did you hear about us?"), then compute conversion rate as search leads ÷ GSC clicks.

## Quick start

1. Commit your target workspace first — the installer changes `CLAUDE.md`, `.agents/`, `.claude/`, and `.pi/`, so a commit lets you roll back.
2. Keep one `pal-growth` copy in a fixed place (not `/tmp`: the installer saves the server path by absolute path, so a deleted copy leaves a dead entry), then run its installer from your workspace root:

   ```bash
   git clone https://github.com/MasterWushi/pal-growth.git ~/pal-growth
   cd /path/to/your-palsync-site
   ~/pal-growth/bin/install.sh
   ```

3. Restart your agent session so `/` lists the new skills, then run `/growth-init` once; it links AuditHelm via `/audithelm-init` if needed (you enter the key outside chat) and stops until Search Console is connected in AuditHelm.
4. Answer its two checkpoints (pricing/proof/market, then tiers/clusters/`Do-Not-Chase`), then run the sprint loop below: `seo-direction` → you approve or reject `growth-propose` drafts → `growth-execute` builds approved site changes on the test instance → you publish → `growth-measure` checks the result.

## Flows

### First-time setup

Run `/growth-init` once; it loads each sub-skill in order, resumes after a stop, never pays for keywords twice, and never runs `growth-execute`. Full steps: [First-time setup in detail](#first-time-setup-in-detail).

1. Preflight (`audithelm-init` if unlinked) — you connect Search Console in AuditHelm if it returns no rows, then rerun.
2. Business profile — you answer one grouped question; it writes `.palsync/growth-profile.json` and copies the checklist.
3. `product-marketing` writes `.agents/product-marketing.md` — Checkpoint 1: you confirm pricing, proof, and market.
4. `/impeccable init` or `/impeccable document` writes `PRODUCT.md` and `DESIGN.md` (tone, tokens, patterns only).
5. `competitor-profiling` writes dated `.agents/competitors/<slug>.md` dossiers plus `.agents/competitors/landscape-YYYY-MM-DD.md`.
6. `seo-direction` writes `STRATEGY.md` and the keyword store — Checkpoint 2: you confirm tiers, top clusters, and `Do-Not-Chase`.
7. `growth-propose site-wide` writes the first scored `DRAFT` proposals, each with a forecast.
8. Hand-back: you review the index and `Owner decision needed:` questions, set `- **Status:** APPROVED`, and run `growth-execute` one at a time.

### Sprint loop

Each sprint refreshes strategy, proposes work, and measures what shipped; only `growth-execute` edits site code, and only the proposal's `Scoped Files`. Rules: [Proposals, Blueprints & Lifecycle](#proposals-blueprints--lifecycle).

1. `seo-direction` refreshes `STRATEGY.md` (dossiers older than 90 days, paid keyword refresh only when needed, `- **Stale:**` on touched open proposals).
2. `growth-propose` writes scored `DRAFT` proposals, applying the latest `Calibration` rows and `## Tested Learnings` (low-data sites rank briefs → `links` → `snippets`/`decay`).
3. You triage: answer `Owner decision needed:`, confirm or reject `Stale:` items, add guidance under `## Approval Notes`, then set `APPROVED` or `REJECTED` with `Rejected Reason`.
4. `growth-execute` builds approved on-site work — Pass A runs `seo-fix`/`seo-autofix` (never run those yourself), Pass B is Copy, Pass C is Design, then `seo-verify` gates on the test instance (backup and Lighthouse baseline first; 3 attempts per gate).
5. You publish in PalBuilder; `growth-measure` runs the production check, then after `Measure After` (default 28 days) records `win`/`neutral`/`loss`/`inconclusive`, `Calibration` rows, and `## Tested Learnings`, plus a revert proposal on a `loss`.
6. Off-site path: for `off-site`/`tracker-task` you or your team do the `Owner steps:` → set `OWNER_DONE` and `Published:` → `growth-measure` measures it.

Status in plain words: `DRAFT` written · `APPROVED` you approved it · `SHIPPED_TEST` built and checked on test · `PUBLISHED` live after the production check matches · `OWNER_DONE` outside-site steps done · `MEASURED` checked after the wait · `REJECTED` closed with a reason.

```mermaid
flowchart LR
  INST["bin/install.sh<br/>then restart session"] --> INIT(["/growth-init<br/>one-time onboarding"])
  INIT --> DIR
  subgraph LOOP["Sprint loop"]
    DIR(["seo-direction<br/>refresh STRATEGY.md"]) --> PROP(["growth-propose<br/>DRAFT proposals"])
    PROP --> TRI{{"Owner triage"}}
    TRI -->|"on-site: APPROVED"| EXE(["growth-execute<br/>Pass A fix/autofix, B Copy, C Design<br/>seo-verify gates → SHIPPED_TEST"])
    TRI -->|"off-site / tracker-task: APPROVED"| OWN{{"Owner/team does Owner steps<br/>OWNER_DONE"}}
    TRI -->|"reject: REJECTED"| REJ{{"Terminal: no execute, no measure"}}
    EXE --> PUB{{"Owner publishes in PalBuilder"}}
    PUB -->|"production check match"| MEA(["growth-measure<br/>after Measure After"])
    OWN --> MEA
    MEA -.->|"Calibration rows and Tested Learnings"| PROP
    MEA -->|"next sprint"| DIR
  end
```

### Monthly work

One scorecard, one tracker export, one AI check, and the checklist cycles each month. Detail: [Skill details](#skill-details) and [Data, Analytics & Measurement](#data-analytics--measurement).

1. `growth-report` writes `.palsync/growth-reports/YYYY-MM.md`; you check it, sign it off, and send it — the skill never sends it.
2. `growth-export` writes `DRAFT` proposals to the tracker `.xlsx`; you upload that file.
3. `seo-geo` reports the AuditHelm AI panel per engine (named, cited, competitors named); a manual panel refresh is paid, so get the cost estimate first.
4. Work the checklist (`CHECKLIST.template.md`) monthly `M*` and quarterly `Q*` items; mark `done` only with evidence.

### Site move

Use `seo-migrate` only for a planned domain, platform, or URL move; it never edits files alone, so routing changes go through `growth-propose` and `growth-execute`. Detail: [Skill details](#skill-details).

1. You confirm the old origin, new origin, move date, and whether the content stays the same.
2. It exports the old inventory (`audithelm_crawl_pages`, Search Console top pages, `audithelm_backlinks`) and saves the 8-week `audithelm_gsc_daily` baseline.
3. It writes `.palsync/growth-worksheets/redirect-map.md` (one hop, `301`/`308`, no chains); you approve it before any routing edit.
4. You run launch checks with `pal-growth seo reach` on the test instance, then on production.
5. You submit the new URLs with `pal-growth seo indexnow --urls <url,url>` (owner-approved; never a test-instance URL).
6. It watches daily clicks against the baseline for 8 weeks and proposes a fix for each lost top page.

## All skills

| Skill | When to use | What it does | What it writes | Run it yourself? |
| --- | --- | --- | --- | --- |
| `growth-init` | First install, once per site | Runs onboarding in order and resumes after a stop | `.palsync/growth-init.md`, `.palsync/growth-profile.json`, `.palsync/seo-context.md`, plus sub-skill files | Yes — run `/growth-init` |
| `seo-direction` | Before proposing, and each sprint refresh | Writes strategy, tiers, keyword map, and `Do-Not-Chase` list | `STRATEGY.md`, `.palsync/growth-keywords.json`, `.palsync/growth-data/`, `Stale:` flags in open proposals | Yes |
| `growth-propose` | To find and score work | Writes draft proposals with forecast and score, and never edits site code | `proposals/NNN-<slug>.md`, `proposals/README.md`, `.palsync/growth-ignored-findings.json`, and `Decision Log` on `delete NNN` | Yes |
| `growth-execute` | After you approve a site proposal | Builds the change on the test instance and records proof | `Scoped Files`; `.palsync/growth-runs/`; `.palsync/growth-briefs/`; proposal status, receipt, `proposals/README.md` | Yes — only for `APPROVED` on-site proposals |
| `growth-measure` | After publish and the wait period | Compares live results with the forecast and records the verdict | `## Measurement`, `## Tested Learnings`, `Calibration` rows, revert proposal, `proposals/README.md` | Yes |
| `growth-export` | When you need a tracker sheet | Writes draft proposals to the tracker import format | `.palsync/growth-data/exports/issues-<date>.xlsx` | Yes — run `/growth-export` |
| `growth-report` | Once a month | Writes the monthly client scorecard | `.palsync/growth-reports/YYYY-MM.md` | Yes — run `/growth-report` |
| `audithelm-init` | Once per site, before AuditHelm tools work | Logs in, links the site, and saves the SEO baseline | Keychain login (service `audithelm`); `.palsync/audithelm.json`; `.palsync/seo-baseline.json`; `.palsync/seo-context.md` stub if missing | Yes — run `/audithelm-init` |
| `palbuilder-seo` | When writing or reviewing a public page head | Gives the head, structured data, sitemap, and AI-search rules | Nothing itself; the caller writes the page head | No — reference loaded by other skills/agents when writing page heads |
| `seo-fix` | Inside an approved run only | Drafts and checks one local fix for one AuditHelm finding | Local edits in `Scoped Files`, returned to `growth-execute` (no push) | No — `growth-execute` runs it |
| `seo-autofix` | Inside an approved run only | Applies safe automatic fixes and recommends the rest | Local edits in `Scoped Files`; `.palsync/seo-reports/YYYY-MM-DD-autofix.md` | No — `growth-execute` runs it |
| `seo-geo` | To check AI-search readiness | Reports `robots.txt`, `llms.txt`, answer blocks, and AI panel results | `.palsync/seo-reports/YYYY-MM-DD-seo-geo.md` (proposals only; no edits, no push) | Yes — run `/seo-geo` |
| `seo-verify` | After an approved push | Refreshes the baseline, rechecks findings, and logs the change | `.palsync/seo-baseline.json`; `.palsync/seo-reports/YYYY-MM-DD-seo-verify.md`; checklist ticks with evidence | Yes — run `/seo-verify [findingId]` after an approved push |
| `seo-migrate` | When you plan a domain, platform, or URL move | Guides the redirect map, launch checks, and 8-week watch | `.palsync/growth-worksheets/redirect-map.md`; `.palsync/growth-data/` baseline; `.palsync/seo-reports/YYYY-MM-DD-seo-migrate.md` | Yes — run `/seo-migrate` |

Third-party skills installed for you:

| Skill | What it is for |
| --- | --- |
| `impeccable` | Design system, brand context, and design checks (one menu entry; `init`, `document`, `polish` are arguments) |
| `product-marketing` | ICP, offers, pricing, proof, and customer words |
| `cro` | Conversion rate improvements on existing pages |
| `copywriting` | New page and section copy |
| `copy-editing` | Polish and clarity pass on existing copy |
| `competitor-profiling` | Dated dossiers with sourced facts per competitor |
| `competitors` | Cross-competitor comparison and landscape |
| `content-strategy` | Hub and new-page planning |
| `link-building` | Off-site link prospects and outreach lists |
| `directory-submissions` | Directory listings for off-site work |
| `free-tools` | Free-tool page ideas for `new-page` proposals |

## Reference

### What Gets Installed

`bin/install.sh` runs from the root of a target `palsync` workspace and installs:

1. **Pruned `impeccable` skills** (`npx impeccable install --scope=project --providers="$PAL_GROWTH_PROVIDERS"`). Unsupported `live*`, `generate*`, `craft*`, `*native*`, `ios.md`, and `android.md` references and their `routing.md` lines are pruned.
2. **10 cherry-picked `coreyhaines31/marketingskills` skills** (via `npx skills add`): `product-marketing`, `cro`, `copywriting`, `copy-editing`, `competitor-profiling`, `competitors`, `content-strategy`, `link-building`, `directory-submissions`, `free-tools`. `ab-testing`, `conversion-tracking`, `ai-seo`, `seo-audit`, `schema`, and `programmatic-seo` are intentionally excluded, and GA4, analytics/tracking setup, `ab-testing`, and `conversion-tracking` references are pruned after install.
3. **7 custom `pal-growth` skills**, copied to `.agents/skills/<name>` with `.claude/skills/<name>` symlinks: `growth-init`, `seo-direction`, `growth-propose`, `growth-execute`, `growth-measure`, `growth-export`, `growth-report`. See [All skills](#all-skills) and [Skill details](#skill-details) for what each one does.
4. **7 SEO/AuditHelm skills moved from palsync**, copied the same way: `audithelm-init`, `palbuilder-seo` (with `references/`), `seo-fix`, `seo-autofix`, `seo-geo`, `seo-verify`, `seo-migrate`. See [Skill details](#skill-details); note `seo-fix`/`seo-autofix` are Pass A sub-skills of `growth-execute` only, so a direct call makes no edits and no push.
5. **7 workspace templates** in `.agents/growth-templates/`:
   - `CLAUDE.growth.md` — managed `<!-- pal-growth:start -->` ... `<!-- pal-growth:end -->` rules block.
   - `STRATEGY.template.md` — tiers, `Keyword Universe`, `Keyword Map`, `Do-Not-Chase`, competitor gaps, `Hubs`, backlog, `Decision Log`, `Off-Site & AI Visibility`.
   - `PROPOSAL.template.md` — plain-language atomic proposal (`## Summary`, `## Problem & Evidence`, `## Proposed Change`, `## Builder Notes`) with `Goal Metric`, `Primary Keyword`, `Secondary Keyword`, `Score`, `Success Metric`, `Forecast`, `Baseline`, `Measure After`, `Published`, `Source` (for `import`), `Verification Receipt`, `Measurement`.
   - `BLUEPRINTS.md` — 7 `new-page` blueprints (`landing-service`, `comparison`, `guide-aeo`, `alternatives`, `integration`, `use-case`, `pricing`), 5-step Mechanical Wiring Checklist, and `Content Brief` reference for `growth-execute` Copy lane.
   - `PLAYBOOKS.md` — cited playbooks for `b2b-saas`, `local-service`, `ecommerce`, `professional-services`, `publisher`, and `generic` (`other`).
   - `CHECKLIST.template.md` — the SEO playbook Part 5 checklist (Phase A gates, monthly `M*` and quarterly `Q*` cycles, Appendix A niche items) with `ID | Item | Done when | Applies | Status | Evidence | Date`, generated from the private seo-playbook repo; do not edit by hand. `growth-init` copies it to `.palsync/growth-checklist.md`.
   - `WORKSHEETS.template.md` — the playbook working sheets (account register, crawler decision record, brand facts, schema matrix, tool register, AI panel prompts, citation audit, link-vetting and disavow logs, and more). A skill copies only the sheet it fills to `.palsync/growth-worksheets/<sheet-slug>.md`. No sheet records a password or a key.
6. **`pal-growth-mcp` MCP registration** — merges the server into each provider config selected by `PAL_GROWTH_PROVIDERS`: `.mcp.json` (Claude), `.codex/config.toml` (Codex, `[mcp_servers.pal-growth]`), and `.pi/mcp.json` (Pi). Never drops another server, so palsync's entry survives.
7. **`CLAUDE.md` managed block** — idempotently injects the rules without disturbing existing instructions.
8. **`proposals/` directory** — created if missing.

### Skill details

- `growth-init` — first-run onboarding (`/growth-init`) that resumes after a stop and ends at the proposal index. Never runs `growth-execute`.
- `seo-direction` — writes `STRATEGY.md` from `## All Business Types` plus the matching `PLAYBOOKS.md` section, AuditHelm telemetry, keyword research, live-SERP intent (3 C's), winnability (`1-5`), 1-2 keyword mapping (`Keyword Map`, `Hubs`), cannibalization confirmation/fixes, and 80/20 tiers, scoring Business Relevance (`<60/100` -> `Do-Not-Chase`), and flags touched open `DRAFT`/`APPROVED` proposals with `- **Stale:**` when strategy changes.
- `growth-propose` — read-only Stage 1 discovery that writes atomic, scored, forecast-backed `DRAFT` proposals (with `Strategy Date`, `Primary Keyword`, `Secondary Keyword`, and `Winnability`-based `Confidence`; refuses keyword overlaps with `Keyword Map`); loads `link-building` and `directory-submissions` only for `links`, `content-strategy` only for hub/new-page planning, and `free-tools` only for a free-tool `new-page` (`palsync` and `pal-growth` rules win when they conflict); `site-wide` and `audithelm` scopes check `.palsync/growth-ignored-findings.json` (90-day recheck) and live pages before keeping `audithelm_triage` findings, never call `audithelm_update_finding`, support `audit` (cross-proposal check including keyword conflicts; broken ID references and missing or invalid fields come from `growth_proposals_validate`, CLI fallback `pal-growth proposals validate --json`), `import` (turn an external file/list into checked `DRAFT` proposals with `Source`), `snippets` (positions 1–7 title/meta rewrites), `decay` (click-loss comparison across saved GSC snapshots), `cannibalization` (competing URL fixes), `links` (off-site prospect lists without paid links/swaps/networks), and safe `delete NNN`, rank work for low-click sites (`<100` clicks/28d: commercial pages with briefs -> `links` -> `snippets`/`decay`), and report `Stale:` proposals.
- `growth-execute` — Stage 2 runner for on-site `APPROVED` proposals (skips `off-site`/`tracker-task` and stops on `Stale:`): the deterministic `growth_can_execute` entry gate (CLI fallback `pal-growth proposals can-execute NNN`) must return `ok` first (dependencies done, profile stamps match), `Scoped Files` are backed up to `.palsync/growth-runs/NNN-before/`, Lighthouse baseline recorded, Copy lane creates/checks a `.palsync/growth-briefs/` content brief and Copy gate for keyword pages, test-instance push with `pal_push`, 3 attempts per gate, receipt recorded (`SHIPPED_TEST`). It is the only runner of `seo-fix`/`seo-autofix` (Pass A; never standalone) and the only caller allowed to use `audithelm_update_finding` — only inside the run, only for the proposal's `- **AuditHelm Finding:**` ids, `In progress` plus notes only, always passing `proposalId` (the tool refuses out-of-scope writes; CLI fallback `pal-growth audithelm update-finding <findingId> --proposal NNN`).
- `growth-measure` — measures `SHIPPED_TEST` / `PUBLISHED` / `OWNER_DONE` proposals after `Measure After` (default `28 days`), verifies the live production title, meta description, canonical, and `H1` against `NNN-protected.json`, computes the verdict on the proposal `Goal Metric` through the deterministic `growth_measure_band` tool (CLI fallback `pal-growth proposals band`), assigns a verdict, writes `## Tested Learnings` only from confirmed wins or losses, and writes a DRAFT revert proposal (`Reverts:`) on a `loss`.
- `growth-export` — read-only `/growth-export` that writes `DRAFT` proposals without a `Project Tracker ID` to an `.xlsx` in the tracker import format (`Issues` sheet). Asks for `Phase` and `Module` on every run, builds `Story` from `## Summary` (or plain `## Problem & Evidence` when `no Summary`), builds `Implementation` from `## Proposed Change` + `## Builder Notes` (or `Owner steps` for `off-site`/`tracker-task`), maps `Type` (Bug, Feature, Improvement, Suggestion, or `Tracker Type` for `tracker-task`) and `Estimate` (Effort 1-5 = 10-60 min), and needs `python3` with `openpyxl` in a temporary venv.
- `growth-report` — read-only on site code and proposals; writes the monthly client scorecard to `.palsync/growth-reports/YYYY-MM.md` in playbook section 6.6 order (goal metric from owner answers, GSC site totals versus the prior `.palsync/growth-data/sc-totals-<periodEnd>.json` snapshot it saves each run, field Core Web Vitals, backlinks, proposal verdicts, checklist progress, data-fault dates, AI settings, next month). Prints `no data: <reason>` for missing sources, never writes `.xlsx`, and leaves `QA sign-off: <name> <date>` empty.
- `audithelm-init` — one-time AuditHelm login, site link, and SEO baseline for this pal. Run once per pal workspace. After it, `/seo-geo`, `/seo-verify`, and `growth-propose` work on this site.
- `palbuilder-seo` — load with `palbuilder-frontend` for public WEB-pal SEO: head, structured data, sitemap/robots/llms.txt, performance, content/E-E-A-T, AI search (GEO), images, hreflang, local, audits via `pal_seo_audit`. Not console pals.
- `seo-fix` — `growth-execute` Pass A sub-step only, for one APPROVED proposal; never run standalone. It drafts the fix as `FILE / ISSUE / PROPOSED DIFF / WHY`, applies the diff locally only, runs lint/schema/agentic and the drift guard, and returns to `growth-execute`. It does not push.
- `seo-autofix` — `growth-execute` Pass A sub-step only, for one APPROVED proposal; never run standalone. It applies the safe AUTO technical fixes, writes one recommendation per HUMAN item, and reports to `.palsync/seo-reports/YYYY-MM-DD-autofix.md`. It does not push.
- `seo-geo` — AI-search readiness (`robots.txt`, `llms.txt`, answer blocks). It does not edit site files or push. It saves proposals to `.palsync/seo-reports/YYYY-MM-DD-seo-geo.md`.
- `seo-verify` — after an approved push, refresh baseline, recheck, log. Run only after the user approved and completed a push. It writes `.palsync/seo-reports/YYYY-MM-DD-seo-verify.md`.
- `seo-migrate` — guide a domain, platform, or URL move with a redirect map (`.palsync/growth-worksheets/redirect-map.md`), launch checks with `pal-growth seo reach`, IndexNow submit, and an 8-week `audithelm_gsc_daily` watch. Use only when the owner plans a move; it does not edit site files or push alone. It writes `.palsync/seo-reports/YYYY-MM-DD-seo-migrate.md`.

### MCP Server

`bin/pal-growth-mcp.js` serves the pal-growth tools over stdio (installed as `pal-growth-mcp`):

- `pal_seo_check` — offline checks on local source files (`lint`, `schema`, `drift`, `agentic`). No login, no lock, no push. A `drift` baseline must stay under the workspace's `.palsync/` directory (default `.palsync/seo-baseline.json`); any other path is rejected as an error.
- `pal_seo_reach` — read-only network check of one origin: per-bot `robots.txt` verdict and HTTP status (a 401/403/429/503 is `blocked`; a user-agent test does not prove a firewall rule), http/https and www/bare redirect variants (pass = one 301/308 hop to one final URL), and certificate days left (warn under 30, error under 7). Only the origin host and its www/bare pair, at most 1 request per second and 60 per run, no cookies.
- `pal_seo_depth` — offline click depth from local `pages/` links: depth from the home page, pages deeper than 3 clicks, and orphans (no inlink). Links that workflows build from data are not seen.
- `pal_seo_audit` — rendered-page SEO audit of the **last pushed** pal, plus advisory Lighthouse (`lighthouse:false` skips it). It also checks `robots.txt`, `llms.txt`, and the sitemap (URLs, `lastmod` dates, and conflicts with each page's canonical, `noindex`, and robots rules). It needs the workspace login in `.palsync.json`.
- `growth_proposals_validate` — read-only deterministic checks over `proposals/*.md` in the workspace: unique ids, valid `Status`/`Type`/`Goal Metric`, status allowed for its type, the `REJECTED` reason, `Tracker Type` and `Owner steps:`, `Depends on`/`Supersedes`/`Reverts` references and `Depends on` cycles, `Published:` dates, and a non-empty `## Summary`. No push, no network.
- `growth_can_execute` — read-only entry gate for `growth-execute`: returns `ok` only when the proposal is `APPROVED` and on-site, has no `Stale:` line, every `Depends on:` proposal is `SHIPPED_TEST`, `PUBLISHED`, `MEASURED`, or `OWNER_DONE`, and the profile and `STRATEGY.md` `Profile confirmedAt` stamps are present and equal; otherwise it returns the `reasons` to stop on.
- `growth_profile_stamp` — read-only profile-stamp check for the hard stop: compares `confirmedAt` in `.palsync/growth-profile.json` with `STRATEGY.md -> Profile confirmedAt` and returns `match` plus a plain-language `reason`; on `match: false`, `growth-propose` stops and names `seo-direction`, and `seo-direction` re-scores Business Relevance and writes the new stamp (no `proposals/` directory needed).
- `growth_measure_due` — read-only list of proposals due for measurement: `PUBLISHED` or `OWNER_DONE` proposals at least `Measure After` days past `Published:` (unparseable `Measure After` falls back to 28 days with a warning); a valid `## Measurement` `Next Check:` overrides that date rule, so the proposal is due only on/after its `Next Check:` (and becomes due at `Next Check:` even before the date rule or with a missing/malformed `Published:` date; a malformed or invalid `Next Check:` is ignored and the date rule decides, and a missing/malformed `Published:` without a valid `Next Check:` warns and cannot become due by date) (`today` optional, `YYYY-MM-DD`); the proposals list comes from the resolved `dir` (never a workspace-root rescan), and a workspace with no `proposals/` directory yet returns no due ids plus a warning while an explicit nonexistent `dir` is a tool error.
- `growth_calibration` — read-only forecast-calibration counts per proposal `Type` (`{accurate, measured, adjust, source}`): recalculated from the raw `Forecast Accurate` (`yes`/`no`; `n/a` not counted) label on each `MEASURED` proposal, falling back to the latest `Calibration` row per `Type` inside `STRATEGY.md -> ## 7. Decision Log` (`source: "decision-log"`) only when a Type has no `Forecast Accurate` label at all (an `n/a`-only Type never falls back); `adjust` is `-1` when at least 3 are measured and fewer than half were accurate. A workspace with no `proposals/` directory yet returns no Types plus a warning (fresh workspace); the counts honour an explicit `dir`.
- `growth_measure_band` — read-only calculated noise band for a `growth-measure` verdict: scales `after` to `beforeDays`, reads site-wide daily clicks for the 12 weeks before `published` (`clientId` defaults to the client linked to this workspace), and returns `{verdict, band, change, cv, weeks, defaults, note}` where `band = max(k × cv × before, 2 × sqrt(before))` (defaults `k = 2`, 12 weeks, `minVolume` 30 clicks — pass `minVolume: 3` for owner-reported conversions/leads). The `note` always states the band comes from site-wide daily data plus a count floor, not page daily data; AuditHelm failures return a toolError.
- `audithelm_*` — the 24 AuditHelm bridge tools: `audithelm_clients`, `audithelm_triage`, `audithelm_striking_distance` (`groupedByPage: true` groups queries under the exact ranking page URL; `groupedByPage: false` on older data returns separate `pages[]` and `queries[]` lists, and unpaired rows cannot establish cannibalization), `audithelm_crawl_pages`, `audithelm_page_facts`, `audithelm_dataforseo`, `audithelm_keyword_metrics`, `audithelm_keyword_ideas`, `audithelm_update_finding` (required `proposalId`: refused unless the named proposal is `APPROVED`, names the `findingId` in `AuditHelm Finding`, and the change is status `In progress` and/or a note; owners use the CLI `pal-growth audithelm update-finding` without `--proposal` for other changes), `audithelm_recheck`, `audithelm_link_checks`, `audithelm_requirements`, `audithelm_reports`, `audithelm_search_console` (with `window`: `latest` (default)/`prior`/`yoy`/`all`, devices/countries/search-appearance samples and brand split), `audithelm_gsc_daily` (`ctr` and `position` are strings; paged by `offset`/`limit` with `total` and `truncated`), `audithelm_index_status`, `audithelm_ai_visibility` (`run` is null when no run exists; with the AI panel: `run.panel` `panelVersion`, per-engine `engineState`, and `results[]` with `promptId`, `brandNamed`, `brandCited`, `citedUrls[]`, `descriptionText`, `competitorsNamed[]`, `runAt`), and the paid `audithelm_backlinks` (limit defaults to 200; cached 30 days — a cache hit needs `limit` not above the cached size, with billing on a cache miss, a requested limit above the cached size, or `refresh: true`; `refresh: true` calls the DataForSEO provider and costs about $0.024 plus $0.000036 per row — give a buffered cost estimate before a paid call and report the actual cost after). Edge cases: `audithelm_dataforseo` field rows are root plus up to 5 top pages and the current writer stores only referring domains and Maps ranks, so competitor and SERP rows read empty on new snapshots; `audithelm_search_console` with `window: all` adds `windows` (each a window object or null) and no stored window gives a null `searchConsole`; `audithelm_index_status` reports null for `contents`, `robotsTxtState`, and `mobileUsability` where AuditHelm has no value; `audithelm_ai_visibility` reports null `brandNamed` and null `competitorsNamed` where the run has none; `audithelm_keyword_metrics` and `audithelm_keyword_ideas` take `location` as a state or city name (a city needs its state, such as "Provo,Utah,United States") or a Google Ads location code, defaulting to the client's Maps state, cache 30 days (hits cost 0), and a null volume means no data, never 0; keyword ideas cost about $0.09 per Google Ads call (Labs $0.012 plus $0.00012 per row) and `audithelm_keyword_metrics` sits under a monthly per-client spend cap ($2 default) plus the workspace DataForSEO cap; `audithelm_keyword_ideas` limit defaults to 50 (max 1000): `seeds` needs 1-20 `seeds` (max 80 characters each), `site` uses `domain` (optional, defaults to the client's domain), `competitor_ranked` requires `domain` set to the competitor host and `gap` requires `competitorDomain` set to the competitor host (`domain` ignored for `gap`). They register only when AuditHelm is configured (env vars, keychain login, or a workspace link). If the config appears mid-session, the server adds them after the next tool call and announces `tools/list_changed`.
- AuditHelm checklist tools — `audithelm_checklist` (`itemId`, `period`, `offset`, `limit`; one item when `itemId` is given) and `audithelm_set_checklist_item` (`itemId`, `period`, `status` `open`/`done`/`N/A`, `evidence`, `notes`, required `rev` from the last read). `notes` hold the information a step asks for. An omitted `evidence` clears the stored text; omitted `notes` stay. This is the client's checklist **stored in AuditHelm**. It is not the workspace file `.palsync/growth-checklist.md`; the two are separate, and no tool copies one to the other.
- AuditHelm target keyword tools — `audithelm_target_keywords` (`status`, `offset`, `limit`; also returns the topics), `audithelm_add_target_keyword` (`phrase`), `audithelm_set_target_keyword_status` (`id`, `from`, `to`), and `audithelm_set_keyword_topics` (`topics`, maximum 5; replaces the full list, `[]` clears it). Approved keywords feed the monthly AI check (maximum 10, of which 3 for ChatGPT), so a change usually has an effect at the next monthly run. These tools are free, unlike `audithelm_keyword_metrics` and `audithelm_keyword_ideas`. They need an AuditHelm version that has the keyword actions; an older one answers `unknown_action`, and the AuditHelm owner must publish the new version.
- `audithelm_set_checklist_item` has standing owner permission: agents read the AuditHelm Playbook checklist at the start of growth or SEO work and update each item as its step finishes, with proof for `done`. Owner-only items stay with the owner. Rules: `skills/palbuilder-seo/references/seo-rules.md` → `AuditHelm Playbook checklist`.
- The three target keyword write tools (`audithelm_add_target_keyword`, `audithelm_set_target_keyword_status`, `audithelm_set_keyword_topics`) run only when the owner asks for that change in the current conversation.
- These four write tools need no proposal, because they change AuditHelm data and not site code. A `conflict` returns the current item or keyword and writes nothing; the agent shows it and does not retry on its own. CLI: `checklist`, `set-checklist-item`, `target-keywords`, `add-target-keyword`, `set-target-keyword-status`, `set-keyword-topics`.

The installer registers this server in `.mcp.json`, `.codex/config.toml`, and `.pi/mcp.json` (per `PAL_GROWTH_PROVIDERS`) by merging a `pal-growth` entry and keeping every other server. The workspace is `PAL_GROWTH_WORKSPACE` (written by the installer), else `PALSYNC_WORKSPACE`, else the process cwd.

**Shared pal lock:** `pal_seo_audit` needs the pal's server-side lock for the rendered preview, and palsync's own MCP server may hold the same per-user lock. The pal-growth server acquires no lock at startup and never releases the lock — no idle release, no release on exit signals, no release on client disconnect. Before every audit it also drops its own cached lock grant, so the audit asks the server again instead of skipping the lock call on a grant palsync may have released; the server re-grants the lock to the same user. This stops pal-growth from dropping a lock that palsync still caches as held, and from trusting a stale one.

**`pal_testing` is per process:** `pal_testing(false)` in palsync's server only stops palsync's own runtime tools in that process; palsync does not persist the flag in the workspace. It does not stop `pal-growth`'s `pal_seo_audit`. pal-growth has no testing toggle; pass `lighthouse:false`, or do not call the audit.

### CLI

The `pal-growth` CLI runs the same code headlessly, when no MCP session exists:

```bash
pal-growth seo <lint|schema|drift|agentic|audit> [--json] [--dir <ws>]
pal-growth seo reach --origin <url> [--path <p>]... [--json]   # bot access, redirects, certificate (network)
pal-growth seo depth [--domain <host>] [--json] [--dir <ws>]   # click depth and orphans (no network)
pal-growth seo indexnow --urls <file|list> [--dry-run] [--json]  # IndexNow submit after an approved production publish
pal-growth seo-audit [--release-lock] [--no-lighthouse] [--json] [--dir <ws>]
pal-growth audithelm <subcommand> [--json]    # pal-growth audithelm --help
pal-growth proposals validate [--json] [--dir <ws>]        # deterministic proposals/*.md checks (no network)
pal-growth proposals can-execute <id> [--json] [--dir <ws>] # growth-execute entry gate for one proposal
pal-growth proposals stamp [--json] [--dir <ws>]           # profile confirmedAt stamp check (0 = match, 1 = blocked)
pal-growth proposals due [--json] [--dir <ws>] [--today YYYY-MM-DD]     # proposals due for measurement
pal-growth proposals calibration [--json] [--dir <ws>]     # forecast calibration by proposal Type
pal-growth proposals band --before <n> --after <n> --before-days <n> --after-days <n> --direction <up|down|unknown> --published <YYYY-MM-DD> [--json] [--dir <ws>] [--client-id <n>] [--min-volume <n>]  # measurement noise band (reads AuditHelm)
```

`pal-growth proposals validate` runs the same checks as `growth_proposals_validate` and `pal-growth proposals can-execute` runs the `growth_can_execute` entry gate (0 = clean / `ok`, 1 = findings / blocked, 2 = bad usage). `pal-growth proposals stamp`, `due`, and `calibration` run the same checks as `growth_profile_stamp`, `growth_measure_due`, and `growth_calibration` (0 = match / command ran, 1 = stamp mismatch, 2 = bad usage). `pal-growth proposals band` runs the same calculation as `growth_measure_band` (0 = band ran, including an `inconclusive` verdict, 1 = AuditHelm could not be read, 2 = bad usage). `pal-growth seo audit` and `pal-growth seo-audit` run the same audit as `pal_seo_audit`. Lighthouse is advisory and never changes the exit code (0 = audit ran with no SEO errors, 1 = SEO errors or the audit could not run, 2 = bad usage). `growth-execute` gate 5 still fails when a category drops more than 5 points below the baseline. The shared pal lock stays held by default: palsync's MCP server for the same user may hold it, and releasing it would leave palsync's cached grant stale. `--release-lock` releases it explicitly; do that only when no palsync MCP session is running.

### AuditHelm Credentials

The `audithelm_*` tools and the `pal-growth audithelm` subcommands call the AuditHelm console web service at CloudPiston. Save the login once, then link each site's workspace:

```bash
pal-growth audithelm login --api-key-file ~/ahk.txt   # or no flag: hidden prompt for the ahk_ key
pal-growth audithelm login --api-key-file ~/ahk.txt --user-file ~/u.txt --pass-file ~/p.txt [--endpoint <url>]
pal-growth audithelm logout                           # remove the saved values
pal-growth audithelm link --domain www.example.com    # match a client by host (ignores www. and case)
pal-growth audithelm link 42                          # or link a clientId directly
pal-growth audithelm status [--json]                  # configured?, source of each value, endpoint, linked clientId
```

Secrets come only from files or the hidden prompt, never from command-line values, and are never printed. `link` writes `.palsync/audithelm.json` (`{clientId, host}`) in the workspace (`--dir` or the current directory; for MCP, `PAL_GROWTH_WORKSPACE` or `PALSYNC_WORKSPACE`). With `--domain`, zero or several matches exit non-zero and list the candidates. `clientId` is optional in every subcommand and tool that takes one; with no clientId and no link, the result is `invalid_input` naming `pal-growth audithelm link`. `status` reports where each value comes from (`env`, `keychain`, `palsync-login`, `default`, or `missing`), never the value.

Each value resolves in this order: environment variable, then the saved keychain login (service `audithelm`, accounts `apiKey`, `user`, `pass`, `endpoint`), then (for user/pass only, when neither is saved) the workspace's palsync CloudPiston login (`.palsync.json` username and its stored password). A keychain with no backend (headless Linux) counts as nothing saved. The environment variables are:

| Variable | Meaning |
|---|---|
| `AUDITHELM_ENDPOINT` | Optional. Web service URL; defaults to the AuditHelm production endpoint. |
| `AUDITHELM_CP_USER` | CloudPiston web service HTTP Basic Auth username. |
| `AUDITHELM_CP_PASS` | CloudPiston web service HTTP Basic Auth password. |
| `AUDITHELM_API_KEY` | AuditHelm workspace API key (`ahk_...`, Settings › Integrations), sent in the JSON body. |

Errors come back as structured codes in the same vocabulary as palsync (`invalid_api_key`, `unknown_action`, `not_found`, `check_already_running`, `keyword_cap`, `bad_keyword`, `bad_mode`, `bad_domain`, `seed_cap`, `bad_location`, `spend_cap_client`, `spend_cap_workspace`, `provider_error`, plus local `not_configured`, `auth_failed`, `invalid_input`, `network_error`, `bad_response`). The full contract, limits, and response shapes are in [`specs/AUDITHELM_CONTRACT.md`](specs/AUDITHELM_CONTRACT.md).

---

### Installation & Updates

Keep the pal-growth checkout in a persistent place: the installer registers the MCP server by absolute path (`node <checkout>/bin/pal-growth-mcp.js`), and a fresh clone has no `node_modules`, so running `npm install --omit=dev` inside the checkout (the installer does this when `node_modules` is missing) and never deleting the checkout while it is configured keeps the entry alive. As an alternative, install the package globally instead (`npm install -g /path/to/pal-growth`, or the git URL) and run `"$(npm root -g)/pal-growth/bin/install.sh"` from your workspace root.

> **palsync must not ship the SEO skills.** pal-growth owns `seo-*`, `palbuilder-seo`, and `audithelm-init`. A palsync build that still bundles them (0.30.0 and older) rewrites and prunes its own copies on every relaunch, so the two installs would overwrite each other. `install.sh` stops with an error when it finds `<palsync>/bundled-context/skills/seo-fix` — resolved from `palsync` on `PATH`, else from `npm root -g`. Update palsync to a build without those skills first. To install anyway, set `PAL_GROWTH_SKIP_PALSYNC_CHECK=1`.

**After install, restart the agent session** so that `/` lists the new skills (`/growth-init`, `/seo-direction`, `/growth-propose`, `/growth-execute`, `/growth-measure`, `/growth-export`, `/growth-report`, `/audithelm-init`, the `seo-*` skills, and the marketing skills). `/impeccable` is one menu entry; `init`, `document`, `polish`, and the rest are arguments to it (for example `/impeccable init`).

> **Updates:** Re-running `bin/install.sh` is the **only supported update path**; do not run standalone `impeccable update` or `skills update`. It re-applies pruning, keeps the 10 allowed `marketingskills`, and refreshes the skills, templates, MCP registration, and managed block.

---

### Environment Variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `PAL_GROWTH_PROVIDERS` | `claude,codex,pi` | Comma-separated provider harnesses passed to `impeccable install --providers` and mapped to `skills add -a` (`claude` -> `claude-code`, `gemini` -> `gemini-cli`, `copilot` -> `github-copilot`). Also selects which MCP configs get the `pal-growth` server: `claude` -> `.mcp.json`, `codex` -> `.codex/config.toml`, `pi` -> `.pi/mcp.json`. |
| `PAL_GROWTH_PROFILE` | `full` | Set to `design` to install only the pruned `impeccable` design skills. It skips the SEO skills, marketing skills, templates, MCP registration, and the `CLAUDE.md` block. See [Design-only install](#design-only-install). |
| `PAL_GROWTH_DIR` | Auto-detected from `bin/install.sh` path | Override the source `pal-growth` directory containing `skills/`, `templates/`, and `bin/pal-growth-mcp.js`. |
| `PAL_GROWTH_WORKSPACE` | Set by the installer in the MCP config | Workspace the `pal-growth-mcp` server audits. Falls back to `PALSYNC_WORKSPACE`, then the process cwd. |
| `PAL_GROWTH_SKIP_PALSYNC_CHECK` | unset | Set to `1` to install beside a palsync that still ships the same-named SEO skills. The skills will collide on palsync's next relaunch. |

```bash
PAL_GROWTH_PROVIDERS="claude,codex" /path/to/pal-growth/bin/install.sh
```

#### Design-only install

For a pal that needs only the design skills, run the installer from the pal root:

```bash
PAL_GROWTH_PROFILE=design /path/to/pal-growth/bin/install.sh
```

This installs the pruned `impeccable` skills only (project scope, per `PAL_GROWTH_PROVIDERS`). It does not touch `CLAUDE.md`, `.mcp.json`, or the SEO skills.

---

### First-time setup in detail

`/growth-init` loads each sub-skill in order, records progress in `.palsync/growth-init.md`, and skips complete steps on a rerun (a rerun never pays for keywords again); it ends at the proposal index and never runs `growth-execute`.

1. **Step 0 — Preflight:** confirms the `pal_*` and `audithelm_*` tools (runs `audithelm-init` if unlinked), gets the client id, checks Search Console with `audithelm_striking_distance` `{"minImpressions":0,"minPos":0,"maxPos":100}`, checks the keyword tools and monthly spend cap, and checks git — asks once for `git init` + first commit if there is no `.git`, otherwise verifies `.gitignore` (`.palsync/growth-data/`, `.palsync/growth-runs/`) and tracked `proposals/` / `STRATEGY.md`. No rows: stop, connect Search Console in AuditHelm, then rerun.
2. **Step 0b — Business profile:** asks one grouped question (`businessType` `b2b-saas`/`local-service`/`ecommerce`/`professional-services`/`publisher`/`other`, `salesMotion`, `primaryConversion`, `market` as `level` + `value`, optional `dealSize`), writes `.palsync/growth-profile.json` (commit it), and copies `CHECKLIST.template.md` to `.palsync/growth-checklist.md` when missing — only Appendix A for the business type (for `other` or `ecommerce`, the types the owner picks with the A.6 worksheet), plus A.7 for multi-language or multi-region sites; `growth` rows are copied as `N/A` with Evidence `optional (growth tier)` (a `growth` row with an `if:` token stays `N/A`), and every `core` row is copied as `open` regardless of `if:` tokens.
3. **Step 1 — Product-marketing context (`product-marketing`):** writes `.agents/product-marketing.md` with ICP, offers, pricing, verified proof, Voice-of-Customer objections, and competitors. **Checkpoint 1:** owner confirms pricing, proof, and market.
4. **Step 2 — Brand & design context (`/impeccable init` or `/impeccable document`):** writes `PRODUCT.md` and `DESIGN.md` with brand tone, visual tokens, and component patterns only.
5. **Step 3 — Dated competitor dossiers (`competitor-profiling` + live web search):** writes `.agents/competitors/<slug>.md` with sourced facts dated under 90 days, plus `.agents/competitors/landscape-YYYY-MM-DD.md` for the cross-competitor landscape report.
6. **Step 4 — SEO direction & keyword research (`seo-direction`):** reads `## All Business Types` plus only the matching `PLAYBOOKS.md` section, pulls telemetry, runs [keyword research](#keyword-research), scores Business Relevance, validates SERPs and AI visibility, maps tiers, writes `STRATEGY.md`, and fills `.palsync/seo-context.md` placeholders. **Checkpoint 2:** owner confirms tiers, top clusters, and `Do-Not-Chase`.
7. **Step 5 — First Stage 1 proposals (`growth-propose`, scope `site-wide`):** writes atomic, scored, forecast-backed `DRAFT` files.
8. **Step 6 — Hand back:** shows the score-sorted proposal index, then open `Owner decision needed:` questions; set approved on-site proposals to `- **Status:** APPROVED` and run `growth-execute` one at a time.

---

### Keyword Research

`seo-direction` finds keywords with real demand; it does not only qualify GSC queries. Never invent a keyword, volume, or KD.

1. **Seeds:** GSC queries, `.agents/product-marketing.md`, competitor dossiers, and owner-named terms.
2. **Expand with `audithelm_keyword_ideas`:** `seeds` (max 20 per call), `site` (falling back to `seeds` with top pages/services on `unknown_action`), and `competitor_ranked` + `gap` modes for the top 3 competitors.
3. **Supplement & classify intent:** Google autocomplete, People Also Ask, and live top-10 Google results for the target `market` via live web search to record the 3 C's and intent (`informational`, `commercial`, `transactional`, `navigational`, `local`, or `mixed`; re-checked every 90 days; mismatches go to `Do-Not-Chase`).
4. **Short list, score & map:** Cluster by intent (variants/questions stay subtopics), get KD (max 200 keywords, `3-5` keywords per `audithelm_keyword_metrics` call with single-keyword retry on failure) and missing volume, estimate cost per call (+ 50% buffer), and score `Winnability: 1-5` (referring domains + default KD bands + weak-SERP signals). Rank by Business Relevance, buying stage (`BOFU` > `MOFU` > `TOFU`), playbook priority, then volume/KD/winnability.
5. **Write `STRATEGY.md -> Keyword Universe`, `Keyword Map`, and `Hubs`:** stage, volume, KD, source, Business Relevance, `target` / `mapped` / `do-not-chase` / `unvalidated`, plus 1 primary and at most 1 secondary keyword per indexable URL (one keyword = one page only) and reciprocal hub-and-spoke internal links.

**Limits (from `specs/AUDITHELM_CONTRACT.md`):**

- A `null` volume means no data or low data, never 0; write `no data`.
- `local-service` uses `state` or `city`; other types use `country`. KD and competitor/gap modes are country-level only.
- Results cache for 30 days (a hit costs $0). The tools share a per-client monthly cap (`keywordMetricsMonthlyCapUsd`, default $2) and a workspace DataForSEO cap; at a cap, paid calls stop and remaining keywords stay `unvalidated`.
- At most 12 `audithelm_keyword_ideas` calls on a first run and 4 on a sprint refresh, unless the owner approves more.

**Keyword store (`.palsync/growth-keywords.json`):** every paid result is saved before use, and a rerun skips calls or rows younger than 90 days. **Commit this file.**

---

### Proposals, Blueprints & Lifecycle

- **One problem, one decision:** each `proposals/NNN-<slug>.md` holds one root cause and one change you can approve or reject alone. One proposal can touch many pages when one root cause causes the problem on all of them.
- **Human triage:** review each `DRAFT`, answer `Owner decision needed:` questions, confirm or reject any `Stale:` proposal, and add guidance under `## Approval Notes`; then set `- **Status:** APPROVED`, or `- **Status:** REJECTED` with `Rejected Reason`. For `off-site` and `tracker-task`, do the `Owner steps:`, then set `OWNER_DONE` and `- **Published:**`.
- **Scopes:** `site-wide`, `template:<name>`, `url:<path>`, `new-pages`, `audithelm`, `audit`, `import`, `snippets`, `decay`, `cannibalization`, `links` — see [Skill details](#skill-details) for what each scope does; `growth-propose` and `seo-direction` end with the due reminder below.
- **Plain-language proposals & `proposals/README.md`:** `## Summary`, `## Problem & Evidence`, and `## Proposed Change` use short plain sentences with explained terms and units; tool names, file paths, IDs, and Pass A/B/C details live in `## Builder Notes`. `growth-propose`, `growth-execute`, and `growth-measure` regenerate `proposals/README.md` (`ID`, `Title`, `Status`, `Type`, `Goal Metric`, `Score`, `Depends on`, `Link`) after each status change.
- **Proposal types (`Type:`):** `template-update`, `tier1-page-optimize`, `tier2-page-refresh`, `new-page`, `tech-seo`, `cro-update` (one conversion change), `off-site` (owner actions outside the site; `growth-execute` never runs it), and `tracker-task` (team work outside the site such as CRM or process changes; uses `Tracker Type` and `Owner steps:`; `growth-execute` never runs it).
- **AuditHelm findings (`site-wide` and `audithelm` scopes):** reads `audithelm_triage` and `audithelm_requirements`, saves raw JSON to `.palsync/growth-data/<YYYY-MM-DD>/`, checks `.palsync/growth-ignored-findings.json` (re-checks after 90 days) and live pages before keeping a finding (recording disproved findings in `.palsync/growth-ignored-findings.json`), and writes one proposal per current, non-`information`, not-`Do-Not-Chase` finding with no duplicate `- **AuditHelm Finding:** <id>`. It maps category to `Type`, sets Impact `5`/`4`/`3` by priority and Confidence `5`, and turns `gsc-*` findings into "investigate in seo-direction" while routing `search-traffic-drop` findings to the `decay` scope. It never calls `audithelm_update_finding`.
- **`new-page` blueprints (`BLUEPRINTS.md`):** `landing-service`, `comparison`, `guide-aeo`, `alternatives`, `integration`, `use-case`, `pricing`, plus the 5-step Mechanical Wiring Checklist; `comparison` and `alternatives` need a `<90`-day competitor dossier.
- **Scores & forecasts:** every proposal records `Score = Impact × Confidence ÷ Effort`, `Success Metric`, `Forecast`, `Baseline`, `Measure After` (default `28 days`, owner-adjustable), `Strategy Date`, and blank `Published:`.
- **Dependencies, `REJECTED` & safe delete:** open proposals are checked for overlaps and linked with `Depends on:`. Prefer `REJECTED` (with `Rejected Reason` starting with `false positive:`, `duplicate of NNN:`, or `out of scope:`) over deleting files. Re-proposing a rejected idea needs new evidence and `Supersedes:`. Delete files only via `growth-propose delete NNN` (refuses `SHIPPED_TEST` or later, cleans all references, logs to `Decision Log`, never reuses `NNN`). `growth-execute` stops unless every dependency is `SHIPPED_TEST`, `PUBLISHED`, `MEASURED`, or `OWNER_DONE`, and stops on any `Stale:` line.
- **Backup, baseline & retries:** `growth-execute` copies existing `Scoped Files` to `.palsync/growth-runs/NNN-before/` and saves Lighthouse scores before Pass A. Any category more than **5 points** below baseline fails gate 5. Each gate allows **3** attempts; on the 3rd failure it restores the backup, deletes new files, undoes `new-page` wiring, re-pushes, keeps `APPROVED`, and writes `Result: FAILED at gate N`.
- **Learning loop:** `growth-measure` writes `- **Forecast Accurate:** yes | no | n/a` on every transition to `MEASURED` (an inconclusive re-check writes `n/a` while still `PUBLISHED`), then appends one `Calibration` row per measured `Type` to `STRATEGY.md -> ## 7. Decision Log` (human-readable history). The next `growth-propose` run reads `## Tested Learnings` plus the per-`Type` counts from `growth_calibration` (CLI fallback `pal-growth proposals calibration --json`), which recalculates from the raw `Forecast Accurate` labels in `src/core/growthState.js` and falls back to the latest `Calibration` row inside `## 7. Decision Log` only when a Type has no label at all: a `Type` with `Y >= 3` and `X/Y < 50%` (`adjust: -1`) lowers `Confidence` by 1 (minimum 1), and a measured `loss` for the same change and page type is not re-proposed without new evidence.
- **Execute gates:** run each eligible `APPROVED` on-site proposal (with no `Stale:` line) through `SEO -> Copy -> Design` lanes. The Copy lane creates/reads a `.palsync/growth-briefs/NNN-<slug>.md` brief from live top-10 results for `new-page`, `tier1-page-optimize`, and `tier2-page-refresh` with copy changes. Push to the **test instance** with `pal_push`, then pass `seoLocal`, `preview` + `impeccable detect`, `seo-verify`, `pal-growth seo audit` Lighthouse scores (5-point regression check), `1440px`/`768px`/`390px` `screenshot`, and `regression`/`completionGate`. The 3rd failure restores the backup and keeps `APPROVED`. Skip Pass B when the proposal marks the change as technical-only (see `skills/growth-execute/SKILL.md`).
- **Profile change:** `STRATEGY.md` records `Profile confirmedAt` from `.palsync/growth-profile.json`. When the profile stamp is newer or missing (`growth_profile_stamp` returns `match: false`; CLI fallback `pal-growth proposals stamp --json`), `seo-direction` re-scores all clusters, including `do-not-chase` rows (free), logs each move, and switches playbook section if `businessType` changed. `growth-propose` and `growth-execute` stop until the stamp matches. `growth-propose`, `seo-direction`, and `growth-init` end with the read-only due reminder from `growth_measure_due` (CLI fallback `pal-growth proposals due --json`).
- **Due reminder:** `growth-propose`, `seo-direction`, and `growth-init` Step 6 end with `N proposals due for measurement: <ids>. Run /growth-measure.` It never measures.
- **Status lifecycle:** on-site `DRAFT` -> `APPROVED` -> `SHIPPED_TEST` -> `PUBLISHED` -> `MEASURED`; `off-site` and `tracker-task` `DRAFT` -> `APPROVED` -> `OWNER_DONE` -> `MEASURED`; `DRAFT` or `APPROVED` -> `REJECTED` (terminal, with `Rejected Reason`). Write only the value on the header line.

```mermaid
stateDiagram-v2
  direction LR
  [*] --> DRAFT: growth-propose
  DRAFT --> APPROVED: owner sets Status
  DRAFT --> REJECTED: owner rejects with Rejected Reason
  APPROVED --> REJECTED: owner rejects with Rejected Reason
  APPROVED --> SHIPPED_TEST: growth-execute (on-site)
  SHIPPED_TEST --> PUBLISHED: owner publishes, production check match
  PUBLISHED --> PUBLISHED: inconclusive, Next Check +28 days
  PUBLISHED --> MEASURED: growth-measure verdict
  APPROVED --> OWNER_DONE: owner/team does Owner steps (off-site / tracker-task)
  OWNER_DONE --> OWNER_DONE: inconclusive, Next Check +28 days
  OWNER_DONE --> MEASURED: growth-measure verdict
  MEASURED --> [*]: loss also writes a DRAFT revert proposal
  REJECTED --> [*]
```

---

### Data, Analytics & Measurement

- **Analytics rule:** Never add analytics or tracking tags or tools, do not use third-party analytics data (for example GA4), and never install or reference `ab-testing` or `conversion-tracking`.
- **First-party analytics:** `growth-measure` reads conversions from the owner's first-party source once its contract is recorded. Until then, measurement uses AuditHelm GSC, AI visibility, and owner-supplied self-reported attribution, and states the gap.
- **Production check & caps:** before the clock starts, `growth-measure` compares the live title, meta description, canonical, and `H1` with `.palsync/growth-runs/NNN-protected.json` (`match | mismatch (<fields>) | not checked (<exact error>)`); a mismatch keeps `SHIPPED_TEST`. AuditHelm GSC keeps at most **25 top queries**, **25 top pages**, and **100 query/page pairs** per 28-day period (ending 3 days before sync); outside those caps, record `no data: outside AuditHelm caps` and mark `inconclusive`. GSC comparisons never span the late-2025 `&num=100` change.
- **AI snapshot:** the panel `runAt` date from `audithelm_ai_visibility` must be on or after `Published:`; otherwise record `no data: AI snapshot <date> predates publish`, assign `inconclusive`, and set the next monthly `Next Check:`. Compare only within one `panelVersion`.
- **AI visibility panel:** `templates/WORKSHEETS.template.md -> ## AI panel prompts` holds up to 20 owner-approved prompts (brand, category, comparison, problem) from `.agents/product-marketing.md` customer words. `seo-geo` reads the panel with `audithelm_ai_visibility` and reports per engine named, cited, accurate (`descriptionText` against the brand facts sheet), and competitors named; an engine with `engineState: "unsupported"` prints `no data: engine not supported`. A change starts a new panel version; never compare results across versions. `growth-report` prints the panel summary in place of the old AI visibility `no data` line. A manual panel refresh is paid (target at most $2 per client per month inside the workspace cap): give the cost estimate first; the monthly panel run needs no extra approval.

---

### Companion & Workspace Files

Never store companion files under `.palsync/cache/` (`palsync` ignores and may delete that folder).

| Path | Purpose | Git handling |
| --- | --- | --- |
| `.palsync/growth-profile.json` | Confirmed business profile (`businessType`, `salesMotion`, `primaryConversion`, `market`). | **Commit** |
| `.palsync/growth-keywords.json` | Paid keyword results, reused for 90 days. | **Commit** |
| `.palsync/growth-ignored-findings.json` | Disproved AuditHelm findings (rechecked after 90 days). | **Commit** |
| `.palsync/growth-init.md` | `growth-init` progress state. | Commit or keep in workspace |
| `.palsync/seo-context.md` | Site context for the `pal-growth` `seo-*` skills. | Commit |
| `.palsync/growth-data/` | Raw AuditHelm JSON saved per date; `.palsync/growth-data/gsc-<period.end>.json` wide GSC history snapshots (filtered pulls like `gsc-<period.end>-pos1-7.json` are never history). | **Can be git-ignored** |
| `.palsync/growth-briefs/` | Content briefs (`NNN-<slug>.md`) from live top-10 results. | Commit or keep in workspace |
| `.palsync/growth-runs/` | `NNN-protected.json`, `NNN-before/` backups, Lighthouse baselines. | Commit or git-ignore |
| `.palsync/growth-checklist.md` | Playbook checklist state (`open` / `done` / `N/A`, with evidence and date). `seo-direction`, `seo-verify`, and `growth-measure` tick items only with evidence. Separate from the AuditHelm checklist: agents update both. | **Commit** |
| `.palsync/indexnow.json` | IndexNow key (`{ key, keyLocation, createdAt }`; 32-character hex, a public value, not a secret). The site serves it at `/<key>.txt` through a workflow route that `growth-execute` adds as a scoped change. `pal-growth seo indexnow` reads it, checks the key route on production with one GET, and submits only changed production URLs after owner approval (never a test instance). Record the key owner in the Account register sheet. | Commit |
| `.palsync/growth-reports/` | Monthly client scorecards (`YYYY-MM.md`) from `growth-report`, in playbook 6.6 order. Each number names its source and period; a missing source prints `no data: <reason>`. QA sign-off stays empty for the owner. | Commit |
| `.palsync/growth-worksheets/` | Filled playbook sheets (`<sheet-slug>.md`), one per sheet that a skill filled. Never passwords or keys. | **Commit** |
| `.agents/competitors/landscape-YYYY-MM-DD.md` | Cross-competitor landscape report (per-competitor dossiers stay at `.agents/competitors/<slug>.md`). | **Commit** |

### Offline skill evals (development only)

`eval/` is for development only and is not shipped (it is not in `package.json -> files`). It holds sample workspaces (`eval/fixtures/<case>/`, canned data only), the case list (`eval/cases.json`), the deterministic checker (`eval/check.js`: `proposals_valid`, `no_site_edits`, `forbidden_tools`, `file_unchanged`, `file_contains`, `file_absent`, `dir_unchanged`, `new_proposal`), and the opt-in runner (`eval/run.sh --agent claude|codex|pi`, which runs the agent in a scrubbed environment with the tool log outside the workspace). It compares skill versions or models on rule failures before release; it never measures real search results and never calls a paid AuditHelm action. See `eval/README.md`.
