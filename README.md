# pal-growth

`pal-growth` adds SEO, conversion, competitor, and design steps to a `palsync` PalBuilder site.
It helps a site owner get more search clicks.
It then helps turn clicks into enquiries or sales.
You approve each change before anyone builds it.
You publish each change yourself.
You measure the result after publish.

`pal-growth` installs into a `palsync` workspace.
It does not change or fork `palsync`.
It also ships the SEO and AuditHelm tools.
Those tools used to live in `palsync`.
The baseline is `palsync` `v0.30.0`.

## Goal

All work must raise search **clicks**.
All work must raise **conversions** from those clicks.
Read clicks from the AuditHelm Search Console site total.
Never add up the capped rows to make a total.
Read conversions from leads the owner reports.
The owner answers: "How did you hear about us?"
Use the same period for clicks and leads.
Divide search leads by Search Console clicks.
The result is the conversion rate.

## Quick start

1. Commit your target workspace first.
   The installer changes `CLAUDE.md`, `.agents/`, `.claude/`, and `.pi/`.
   A commit lets you undo the install.
2. Keep one `pal-growth` copy in a fixed place.
   Do not use a copy in `/tmp`.
   The installer saves the server path by absolute path.
   A deleted copy leaves a dead server entry.
3. Run the installer from your target workspace root:

   ```bash
   git clone https://github.com/MasterWushi/pal-growth.git ~/pal-growth
   cd /path/to/your-palsync-site
   ~/pal-growth/bin/install.sh
   ```

4. Restart your agent session.
   The `/` menu then lists the new skills.
5. Run `/growth-init` once.
   It sets up the site step by step.
   It needs one human step first: connect Search Console in AuditHelm.
   It also links AuditHelm with `/audithelm-init` if needed.
   You enter the AuditHelm key outside chat.
6. Answer the checkpoint questions.
   Confirm pricing, proof, and market.
   Confirm tiers, top clusters, and `Do-Not-Chase`.
7. Run the sprint loop.
   `seo-direction` refreshes `STRATEGY.md`.
   `growth-propose` writes draft proposals.
   You approve or reject each proposal.
   `growth-execute` builds approved site changes on the test instance.
   You publish the change in PalBuilder.
   `growth-measure` checks the result later.

See [Flows](#flows) for the full steps.
See [Reference](#reference) for server, install, and file details.

## Flows

### First-time setup

Run `/growth-init` once after install.
It loads each sub-skill in order.
It saves progress in `.palsync/growth-init.md`.
A rerun skips steps that are done.
A rerun never pays for keywords again.
It never runs `growth-execute`.

1. **Step 0 — Preflight.**
   It checks the `pal_*` and `audithelm_*` tools.
   It runs `audithelm-init` if the site is not linked.
   It gets the client id.
   It checks Search Console with `audithelm_striking_distance` `{"minImpressions":0,"minPos":0,"maxPos":100}`.
   It checks the keyword tools.
   It states the monthly spend cap.
   It checks git.
   With no `.git`, it asks once for `git init` and a first commit.
   With `.git`, it checks `.gitignore` has `.palsync/growth-data/` and `.palsync/growth-runs/`.
   It also checks `proposals/` and `STRATEGY.md` are tracked.
   No rows means Search Console is not connected.
   Connect Search Console in the AuditHelm UI.
   Then run `/growth-init` again.
2. **Step 0b — Business profile.**
   It asks one grouped question.
   Answer `businessType`, `salesMotion`, `primaryConversion`, and `market`.
   `businessType` is `b2b-saas`, `local-service`, `ecommerce`, `professional-services`, `publisher`, or `other`.
   `market` has a `level` and a `value`.
   `dealSize` is optional.
   It writes `.palsync/growth-profile.json`.
   Commit that file.
   It copies `CHECKLIST.template.md` to `.palsync/growth-checklist.md` if missing.
   It copies only Appendix A for your business type.
   It adds A.7 for multi-language or multi-region sites.
3. **Step 1 — Product marketing context.**
   It loads `product-marketing`.
   It writes `.agents/product-marketing.md`.
   The file holds ICP, offers, pricing, verified proof, Voice-of-Customer objections, and competitors.
   **Checkpoint 1:** confirm pricing, proof, and market.
4. **Step 2 — Brand and design context.**
   It runs `/impeccable init` or `/impeccable document`.
   It writes `PRODUCT.md` and `DESIGN.md`.
   Those files hold brand tone, visual tokens, and component patterns only.
5. **Step 3 — Competitor dossiers.**
   It loads `competitor-profiling` and `web-research-mcp`.
   It writes `.agents/competitors/<slug>.md` per competitor.
   Each dossier has sourced facts.
   Each dossier is dated under 90 days old.
   It also writes `.agents/competitors/landscape-YYYY-MM-DD.md`.
   That file is the cross-competitor landscape report.
6. **Step 4 — SEO direction.**
   It runs `seo-direction`.
   It reads only the matching `PLAYBOOKS.md` section.
   It pulls telemetry and runs [keyword research](#keyword-research).
   It scores Business Relevance.
   It validates SERPs and AI visibility.
   It writes `STRATEGY.md`.
   It fills `.palsync/seo-context.md` placeholders.
   **Checkpoint 2:** confirm tiers, top clusters, and `Do-Not-Chase`.
7. **Step 5 — First proposals.**
   It runs `growth-propose` with scope `site-wide`.
   It writes scored `DRAFT` proposals.
   Each proposal has a forecast.
8. **Step 6 — Hand back.**
   It shows the proposal index sorted by score.
   It then shows open `Owner decision needed:` questions.
   Set approved site proposals to `- **Status:** APPROVED`.
   Run `growth-execute` one at a time.

### Sprint loop

Repeat this loop for each sprint.

1. Refresh strategy with `seo-direction`.
   Refresh any competitor dossier older than 90 days.
   Re-run `seo-direction` with latest AuditHelm telemetry.
   Include AI visibility and SERP checks.
   Update `STRATEGY.md`.
   Pay only for new seeds, competitors, or owner terms.
   Pay only for results older than 90 days.
   If the profile stamp is newer or missing, re-score all clusters free.
   Flag touched open `DRAFT` or `APPROVED` proposals with `- **Stale:**` when strategy changes.
   Commit the keyword store.
2. Find work with `growth-propose`.
   Scopes are `site-wide`, `template:<name>`, `url:<path>`, `new-pages`, `audithelm`, `audit`, `import`, `snippets`, `decay`, `cannibalization`, and `links`.
   `PLAYBOOKS.md` guides the checks.
   `STRATEGY.md -> Do-Not-Chase` filters the checks.
   `.palsync/growth-ignored-findings.json` filters disproved findings.
   Sites with little data rank work differently.
   Little data means under 100 clicks in 28 days.
   For those sites, rank commercial pages with briefs first.
   Then rank `links`, then `snippets` and `decay`.
   `decay` writes `skipped: not enough history` until 2 or more saved snapshots exist.
   Apply the latest `Calibration` row and `## Tested Learnings`.
   Write scored `DRAFT` proposals with `Strategy Date`.
   Report any `Stale:` proposals.
   End with the due reminder.
3. Triage proposals yourself.
   Review each `DRAFT` proposal.
   Answer `Owner decision needed:` questions.
   Confirm or reject any `Stale:` proposal.
   Add guidance under `## Approval Notes`.
   Set `- **Status:** APPROVED` to approve.
   Set `- **Status:** REJECTED` with `Rejected Reason` to reject.
4. Build approved site changes with `growth-execute`.
   It runs only on-site `APPROVED` proposals.
   It stops on any `Stale:` proposal.
   It runs Pass A, then Pass B, then Pass C.
   Pass A runs `seo-fix` and `seo-autofix`.
   Never run `seo-fix` or `seo-autofix` yourself.
   Pass B is the Copy lane.
   Pass C is the Design lane.
   It backs up `Scoped Files` first.
   It records Lighthouse scores before Pass A.
   It pushes once to the test instance with `pal_push`.
   It then runs `seo-verify` at its verification gate.
   Each gate allows 3 attempts.
   The 3rd failure restores the backup.
   The proposal stays `APPROVED` after a 3rd failure.
5. Publish the verified change yourself in PalBuilder.
6. Measure the result with `growth-measure`.
   It asks for publish dates.
   It runs the production check first.
   After `Measure After` (default 28 days), compare results with `Forecast`.
   Include confounders in the comparison.
   Set status to `MEASURED`.
   Give verdict `win`, `neutral`, `loss`, or `inconclusive`.
   Append one `Calibration` row per measured `Type` to `STRATEGY.md -> Decision Log`.
   Write `## Tested Learnings` only from confirmed wins or losses.
   On a `loss`, it writes a DRAFT revert proposal with `- **Reverts:** <id>`.

For work outside the site, the path differs:

1. `growth-propose` writes an `off-site` or `tracker-task` proposal.
2. You approve it.
3. You or your team do the `Owner steps:`.
4. Set status to `OWNER_DONE`.
5. Set `- **Published:**`.
6. `growth-measure` measures it later.

Only `growth-execute` edits site code.
It edits only the proposal's `Scoped Files`.
Each skill writes only in its own lane.

Status words in plain language:

- `DRAFT`: written, not yet approved.
- `APPROVED`: you approved it.
- `SHIPPED_TEST`: built and checked on the test instance.
- `PUBLISHED`: live in production after the production check matches.
- `OWNER_DONE`: you or your team finished the outside-site steps.
- `MEASURED`: checked after the wait period.
- `REJECTED`: closed for good, with a reason.

```mermaid
flowchart LR
  INST["bin/install.sh<br/>then restart session"] --> INIT(["/growth-init<br/>one-time onboarding"])
  INIT --> DIR
  subgraph LOOP["Sprint loop"]
    DIR(["seo-direction<br/>refresh STRATEGY.md<br/>requalify after profile change"]) --> PROP(["growth-propose<br/>DRAFT proposals"])
    PROP --> TRI{{"Owner triage"}}
    TRI -->|"on-site: APPROVED"| EXE(["growth-execute<br/>SHIPPED_TEST"])
    EXE --> PASSA["Pass A: seo-fix / seo-autofix<br/>Pass B: Copy<br/>Pass C: Design"]
    PASSA --> VERIFY["seo-verify<br/>test-instance gates"]
    VERIFY --> EXE2{{"SHIPPED_TEST"}}
    TRI -->|"off-site / tracker-task: APPROVED"| OWN{{"Owner/team does Owner steps<br/>OWNER_DONE"}}
    TRI -->|"reject: REJECTED"| REJ{{"Terminal: no execute,<br/>no measure"}}
    EXE2 --> PUB{{"Owner publishes<br/>in PalBuilder"}}
    PUB -->|"production check match"| MEA(["growth-measure<br/>after Measure After"])
    OWN --> MEA
    MEA -.->|"Calibration rows and Tested Learnings"| PROP
    MEA -->|"next sprint"| DIR
  end
```

### Monthly work

1. Run `growth-report` each month.
   It writes the client scorecard.
   It compares Search Console totals with the prior month.
   It lists verdicts, checklist progress, and data faults.
   It lists AI settings and next month actions.
   You check the scorecard.
   You sign it off.
   You send it.
   The skill never sends it.
2. Run `growth-export` when the owner wants a tracker sheet.
   It writes `DRAFT` proposals to an `.xlsx` file.
   The owner uploads that file to the project tracker.
3. Check AI visibility with `seo-geo`.
   It reads the AuditHelm AI panel.
   It reports named, cited, and competitors named per engine.
   Use the monthly panel run.
   A manual panel run is paid.
   Get a cost estimate first.
4. Work the checklist cycles.
   `CHECKLIST.template.md` has monthly `M*` items.
   It has quarterly `Q*` items.
   It has Phase A gates and Appendix A niche items.
   Mark `done` only with evidence.
   Evidence means a tool result or a dated record.

### Site move

Use `seo-migrate` only for a planned move.
A move means a new domain, platform, or URL structure.

1. Confirm old origin, new origin, move date, and content sameness with the owner.
2. Export the old inventory.
   Use `audithelm_crawl_pages`, Search Console top pages, and `audithelm_backlinks`.
   Save the 8-week daily baseline with `audithelm_gsc_daily`.
3. Write the redirect map.
   The map lives at `.palsync/growth-worksheets/redirect-map.md`.
   Each old URL maps to one final URL.
   Use one hop with `301` or `308`.
   Show the map to the owner before any routing edit.
4. Run launch checks with `pal-growth seo reach`.
   Check each map row on the test instance.
   Then check each row on production.
5. Submit the new URLs with IndexNow.
   Run `pal-growth seo indexnow --urls <url,url>`.
   This is an owner-approved external write.
   Never submit a test instance URL.
6. Watch traffic for 8 weeks.
   Compare daily clicks with the pre-move baseline each week.
   Write a proposal for each lost top page.

`seo-migrate` does not edit site files alone.
Routing changes go through `growth-propose` and `growth-execute`.
The full detail is in the [reference](#reference) and the skill file.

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

1. **Pruned `impeccable` skills** (`npx impeccable install --scope=project --providers="$PAL_GROWTH_PROVIDERS"`). Unsupported `live*`, `generate*`, `craft*`, and `*native*` references and their `routing.md` lines are pruned.
2. **10 cherry-picked `coreyhaines31/marketingskills` skills** (via `npx skills add`): `product-marketing`, `cro`, `copywriting`, `copy-editing`, `competitor-profiling`, `competitors`, `content-strategy`, `link-building`, `directory-submissions`, `free-tools`. `ab-testing`, `conversion-tracking`, `ai-seo`, `seo-audit`, `schema`, and `programmatic-seo` are intentionally excluded, and GA4, analytics/tracking setup, `ab-testing`, and `conversion-tracking` references are pruned after install.
3. **7 custom `pal-growth` skills**, copied to `.agents/skills/<name>` with `.claude/skills/<name>` symlinks: `growth-init`, `seo-direction`, `growth-propose`, `growth-execute`, `growth-measure`, `growth-export`, `growth-report`. See [All skills](#all-skills) for when to use each one. See [Skill details](#skill-details) for the full behaviour of each one.
4. **7 SEO/AuditHelm skills moved from palsync**, copied the same way: `audithelm-init`, `palbuilder-seo` (with `references/`), `seo-autofix` and `seo-fix` (Pass A sub-skills of `growth-execute` only — a direct `/seo-fix` or `/seo-autofix` call makes no edits and no push; run `/growth-propose`, approve, then `/growth-execute`), `seo-geo`, `seo-verify`, plus `seo-migrate` (site-move guide: redirect map in `.palsync/growth-worksheets/redirect-map.md`, launch checks with `pal-growth seo reach`, IndexNow submit, and an 8-week `audithelm_gsc_daily` watch).
5. **7 workspace templates** in `.agents/growth-templates/`:
   - `CLAUDE.growth.md` — managed `<!-- pal-growth:start -->` ... `<!-- pal-growth:end -->` rules block.
   - `STRATEGY.template.md` — tiers, `Keyword Universe`, `Keyword Map`, `Do-Not-Chase`, competitor gaps, `Hubs`, backlog, `Decision Log`, `Off-Site & AI Visibility`.
   - `PROPOSAL.template.md` — plain-language atomic proposal (`## Summary`, `## Problem & Evidence`, `## Proposed Change`, `## Builder Notes`) with `Goal Metric`, `Primary Keyword`, `Secondary Keyword`, `Score`, `Success Metric`, `Forecast`, `Baseline`, `Measure After`, `Published`, `Source` (for `import`), `Verification Receipt`, `Measurement`.
   - `BLUEPRINTS.md` — 7 `new-page` blueprints (`landing-service`, `comparison`, `guide-aeo`, `alternatives`, `integration`, `use-case`, `pricing`), 5-step Mechanical Wiring Checklist, and `Content Brief` reference for `growth-execute` Copy lane.
   - `PLAYBOOKS.md` — cited playbooks for `b2b-saas`, `local-service`, `ecommerce`, `professional-services`, `publisher`, and `generic` (`other`).
   - `CHECKLIST.template.md` — the SEO playbook Part 5 checklist (Phase A gates, monthly `M*` and quarterly `Q*` cycles, Appendix A niche items) with `ID | Item | Status | Evidence | Date`. `growth-init` copies it to `.palsync/growth-checklist.md`.
   - `WORKSHEETS.template.md` — the playbook working sheets (account register, crawler decision record, brand facts, schema matrix, tool register, AI panel prompts, citation audit, link-vetting and disavow logs, and more). A skill copies only the sheet it fills to `.palsync/growth-worksheets/<sheet-slug>.md`. No sheet records a password or a key.
6. **`pal-growth-mcp` MCP registration** — merges the server into each provider config selected by `PAL_GROWTH_PROVIDERS`: `.mcp.json` (Claude), `.codex/config.toml` (Codex, `[mcp_servers.pal-growth]`), and `.pi/mcp.json` (Pi). Never drops another server, so palsync's entry survives.
7. **`CLAUDE.md` managed block** — idempotently injects the rules without disturbing existing instructions.
8. **`proposals/` directory** — created if missing.

### Skill details

- `growth-init` — first-run onboarding (`/growth-init`) that resumes after a stop and ends at the proposal index. Never runs `growth-execute`.
- `seo-direction` — writes `STRATEGY.md` from the matching `PLAYBOOKS.md` section, AuditHelm telemetry, keyword research, live-SERP intent (3 C's), winnability (`1-5`), 1-2 keyword mapping (`Keyword Map`, `Hubs`), cannibalization confirmation/fixes, and 80/20 tiers, scoring Business Relevance (`<60/100` -> `Do-Not-Chase`), and flags touched open `DRAFT`/`APPROVED` proposals with `- **Stale:**` when strategy changes.
- `growth-propose` — read-only Stage 1 discovery that writes atomic, scored, forecast-backed `DRAFT` proposals (with `Strategy Date`, `Primary Keyword`, `Secondary Keyword`, and `Winnability`-based `Confidence`; refuses keyword overlaps with `Keyword Map`); loads `link-building` and `directory-submissions` only for `links`, `content-strategy` only for hub/new-page planning, and `free-tools` only for a free-tool `new-page` (`palsync` and `pal-growth` rules win when they conflict); `site-wide` and `audithelm` scopes check `.palsync/growth-ignored-findings.json` (90-day recheck) and live pages before keeping `audithelm_triage` findings, never call `audithelm_update_finding`, support `audit` (cross-proposal check including keyword conflicts), `import` (turn an external file/list into checked `DRAFT` proposals with `Source`), `snippets` (positions 1–7 title/meta rewrites), `decay` (click-loss comparison across saved GSC snapshots), `cannibalization` (competing URL fixes), `links` (off-site prospect lists without paid links/swaps/networks), and safe `delete NNN`, rank work for low-click sites (`<100` clicks/28d: commercial pages with briefs -> `links` -> `snippets`/`decay`), and report `Stale:` proposals.
- `growth-execute` — Stage 2 runner for on-site `APPROVED` proposals (skips `off-site`/`tracker-task` and stops on `Stale:`): dependencies must be done, `Scoped Files` are backed up to `.palsync/growth-runs/NNN-before/`, Lighthouse baseline recorded, Copy lane creates/checks a `.palsync/growth-briefs/` content brief and Copy gate for keyword pages, test-instance push with `pal_push`, 3 attempts per gate, receipt recorded (`SHIPPED_TEST`). It is the only runner of `seo-fix`/`seo-autofix` (Pass A; never standalone) and the only caller allowed to use `audithelm_update_finding` — only inside the run, only for the proposal's `- **AuditHelm Finding:**` ids, `In progress` plus notes only.
- `growth-measure` — measures `SHIPPED_TEST` / `PUBLISHED` / `OWNER_DONE` proposals after `Measure After` (default `28 days`), verifies the live production title, meta description, canonical, and `H1` against `NNN-protected.json`, computes the verdict on the proposal `Goal Metric`, assigns a verdict, writes `## Tested Learnings` only from confirmed wins or losses, and writes a DRAFT revert proposal (`Reverts:`) on a `loss`.
- `growth-export` — read-only `/growth-export` that writes `DRAFT` proposals without a `Project Tracker ID` to an `.xlsx` in the tracker import format (`Issues` sheet). Asks for `Phase` and `Module` on every run, builds `Story` from `## Summary` (or plain `## Problem & Evidence` when `no Summary`), builds `Implementation` from `## Proposed Change` + `## Builder Notes` (or `Owner steps` for `off-site`/`tracker-task`), maps `Type` (Bug, Feature, Improvement, Suggestion, or `Tracker Type` for `tracker-task`) and `Estimate` (Effort 1-5 = 10-60 min), and needs `python3` with `openpyxl` in a temporary venv.
- `growth-report` — read-only on site code and proposals; writes the monthly client scorecard to `.palsync/growth-reports/YYYY-MM.md` in playbook section 6.6 order (goal metric from owner answers, GSC site totals versus the prior `.palsync/growth-data/sc-totals-<periodEnd>.json` snapshot it saves each run, field Core Web Vitals, backlinks, proposal verdicts, checklist progress, data-fault dates, AI settings, next month). Prints `no data: <reason>` for missing sources, never writes `.xlsx`, and leaves `QA sign-off: <name> <date>` empty.
- `audithelm-init` — one-time AuditHelm login, site link, and SEO baseline for this pal. Run once per pal workspace. After it, `/seo-geo`, `/seo-verify`, and `growth-propose` work on this site.
- `palbuilder-seo` — load with `palbuilder-frontend` for public WEB-pal SEO: head, structured data, sitemap/robots/llms.txt, performance, content/E-E-A-T, AI search (GEO), images, hreflang, local, audits via `pal_seo_audit`. Not console pals.
- `seo-fix` — `growth-execute` Pass A sub-step only, for one APPROVED proposal; never run standalone. It drafts the fix as `FILE / ISSUE / PROPOSED DIFF / WHY`, applies the diff locally only, runs lint/schema/agentic and the drift guard, and returns to `growth-execute`. It does not push.
- `seo-autofix` — `growth-execute` Pass A sub-step only, for one APPROVED proposal; never run standalone. It applies the safe AUTO technical fixes, writes one recommendation per HUMAN item, and reports to `.palsync/seo-reports/YYYY-MM-DD-autofix.md`. It does not push.
- `seo-geo` — AI-search readiness (`robots.txt`, `llms.txt`, answer blocks). It does not edit site files or push. It saves proposals to `.palsync/seo-reports/YYYY-MM-DD-seo-geo.md`.
- `seo-verify` — after an approved push, refresh baseline, recheck, log. Run only after the user approved and completed a push. It writes `.palsync/seo-reports/YYYY-MM-DD-seo-verify.md`.
- `seo-migrate` — guide a domain, platform, or URL move with a redirect map and 8-week watch. Use only when the owner plans a move. It does not edit site files or push alone. It writes `.palsync/seo-reports/YYYY-MM-DD-seo-migrate.md`.

### MCP Server

`bin/pal-growth-mcp.js` serves the pal-growth tools over stdio (installed as `pal-growth-mcp`):

- `pal_seo_check` — offline checks on local source files (`lint`, `schema`, `drift`, `agentic`). No login, no lock, no push. A `drift` baseline must stay under the workspace's `.palsync/` directory (default `.palsync/seo-baseline.json`); any other path is rejected as an error.
- `pal_seo_reach` — read-only network check of one origin: per-bot `robots.txt` verdict and HTTP status (a 401/403/429/503 is `blocked`; a user-agent test does not prove a firewall rule), http/https and www/bare redirect variants (pass = one 301/308 hop to one final URL), and certificate days left (warn under 30, error under 7). Only the origin host and its www/bare pair, at most 1 request per second and 60 per run, no cookies.
- `pal_seo_depth` — offline click depth from local `pages/` links: depth from the home page, pages deeper than 3 clicks, and orphans (no inlink). Links that workflows build from data are not seen.
- `pal_seo_audit` — rendered-page SEO audit of the **last pushed** pal, plus advisory Lighthouse (`lighthouse:false` skips it). It needs the workspace login in `.palsync.json`.
- `audithelm_*` — the 18 AuditHelm bridge tools: `audithelm_clients`, `audithelm_triage`, `audithelm_striking_distance`, `audithelm_crawl_pages`, `audithelm_page_facts`, `audithelm_dataforseo`, `audithelm_keyword_metrics`, `audithelm_keyword_ideas`, `audithelm_update_finding`, `audithelm_recheck`, `audithelm_link_checks`, `audithelm_requirements`, `audithelm_reports`, `audithelm_search_console` (with `window`: `latest`/`prior`/`yoy`/`all`, devices/countries/search-appearance samples and brand split), `audithelm_gsc_daily`, `audithelm_index_status`, `audithelm_ai_visibility` (with the AI panel: `run.panel` `panelVersion`, per-engine `engineState`, and `results[]` with `promptId`, `brandNamed`, `brandCited`, `citedUrls[]`, `descriptionText`, `competitorsNamed[]`, `runAt`), and the paid `audithelm_backlinks` (cached 30 days; `refresh: true` calls the DataForSEO provider and costs about $0.024 plus $0.000036 per row — estimate the cost before a refresh). They register only when AuditHelm is configured (env vars, keychain login, or a workspace link). If the config appears mid-session, the server adds them after the next tool call and announces `tools/list_changed`.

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
```

`pal-growth seo audit` and `pal-growth seo-audit` run the same audit as `pal_seo_audit`. Lighthouse is advisory and never changes the exit code (0 = audit ran with no SEO errors, 1 = SEO errors or the audit could not run, 2 = bad usage). The shared pal lock stays held by default: palsync's MCP server for the same user may hold it, and releasing it would leave palsync's cached grant stale. `--release-lock` releases it explicitly; do that only when no palsync MCP session is running.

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

```mermaid
flowchart LR
  C{{"Commit the target workspace"}} --> I["bin/install.sh<br/>from the workspace root"]
  I --> P["impeccable, pruned"]
  I --> M["10 marketing skills"]
  I --> S["16 pal-growth skills<br/>+ .claude/skills symlinks"]
  I --> T[".agents/growth-templates/"]
  I --> MCP["MCP configs<br/>.mcp.json / .codex / .pi"]
  I --> B["CLAUDE.md managed block"]
  I --> D["proposals/"]
  P & M & S & T & MCP & B & D --> R{{"Restart the agent session"}}
  R --> G(["/growth-init"])
```

> **Commit first.** Commit the target workspace before you install. The installer changes `CLAUDE.md`, `.agents/`, `.claude/`, and `.pi/`, so a commit lets you roll back.

Keep the pal-growth checkout in a persistent place. The installer registers the MCP server by absolute path (`node <checkout>/bin/pal-growth-mcp.js`), and a fresh clone has no `node_modules`, so a checkout in `/tmp` that is deleted afterwards leaves a dead MCP entry. Clone once, then run its installer from the root of your target `palsync` workspace:

```bash
git clone https://github.com/MasterWushi/pal-growth.git ~/pal-growth
cd /path/to/your-palsync-site
~/pal-growth/bin/install.sh
```

The installer runs `npm install --omit=dev` inside the checkout when it has no `node_modules`, then registers the server by absolute path. Re-run the same command to update. Do not delete the checkout while it is configured.

As an alternative, install the package globally and run the installer from the global copy:

```bash
npm install -g /path/to/pal-growth        # or the git URL
cd /path/to/your-palsync-site
"$(npm root -g)/pal-growth/bin/install.sh"
```

> **palsync must not ship the SEO skills.** pal-growth owns `seo-*`, `palbuilder-seo`, and `audithelm-init`. A palsync build that still bundles them (0.30.0 and older) rewrites and prunes its own copies on every relaunch, so the two installs would overwrite each other. `install.sh` stops with an error when it finds `<palsync>/bundled-context/skills/seo-fix` — resolved from `palsync` on `PATH`, else from `npm root -g`. Update palsync to a build without those skills first. To install anyway, set `PAL_GROWTH_SKIP_PALSYNC_CHECK=1`.

**After install, restart the agent session** so that `/` lists the new skills (`/growth-init`, `/seo-direction`, `/growth-propose`, `/growth-execute`, `/growth-measure`, `/growth-export`, `/growth-report`, `/audithelm-init`, the `seo-*` skills, and the marketing skills). `/impeccable` is one menu entry; `init`, `document`, `polish`, and the rest are arguments to it (for example `/impeccable init`).

> **Updates:** Re-running `bin/install.sh` is the **only supported update path**; do not run standalone `impeccable update` or `skills update`. It re-applies pruning, keeps the 10 allowed `marketingskills`, and refreshes the skills, templates, MCP registration, and managed block.

---

### Environment Variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `PAL_GROWTH_PROVIDERS` | `claude,codex,pi` | Comma-separated provider harnesses passed to `impeccable install --providers` and mapped to `skills add -a` (`claude` -> `claude-code`, `gemini` -> `gemini-cli`, `copilot` -> `github-copilot`). Also selects which MCP configs get the `pal-growth` server: `claude` -> `.mcp.json`, `codex` -> `.codex/config.toml`, `pi` -> `.pi/mcp.json`. |
| `PAL_GROWTH_DIR` | Auto-detected from `bin/install.sh` path | Override the source `pal-growth` directory containing `skills/`, `templates/`, and `bin/pal-growth-mcp.js`. |
| `PAL_GROWTH_WORKSPACE` | Set by the installer in the MCP config | Workspace the `pal-growth-mcp` server audits. Falls back to `PALSYNC_WORKSPACE`, then the process cwd. |
| `PAL_GROWTH_SKIP_PALSYNC_CHECK` | unset | Set to `1` to install beside a palsync that still ships the same-named SEO skills. The skills will collide on palsync's next relaunch. |

```bash
PAL_GROWTH_PROVIDERS="claude,codex" /path/to/pal-growth/bin/install.sh
```

---

### First-time setup in detail

The numbered steps are in [First-time setup](#first-time-setup).
The diagram below shows the same order.

```mermaid
flowchart TD
  A(["/growth-init"]) --> S0["Step 0: Preflight<br/>pal_* and audithelm_* tools, client id"]
  S0 --> GSC{"Search Console<br/>returns rows?"}
  GSC -->|"no"| H0{{"STOP: connect Search Console<br/>in AuditHelm UI, then rerun"}}
  GSC -->|"yes"| S0b["Step 0b: Business profile<br/>.palsync/growth-profile.json"]
  S0b --> S1["Step 1: product-marketing<br/>.agents/product-marketing.md"]
  S1 --> C1{{"Checkpoint 1: owner confirms<br/>pricing, proof, market"}}
  C1 --> S2["Step 2: /impeccable init or document<br/>PRODUCT.md and DESIGN.md"]
  S2 --> S3["Step 3: competitor-profiling<br/>dated competitor dossiers"]
  S3 --> S4["Step 4: seo-direction<br/>STRATEGY.md and keyword store"]
  S4 --> C2{{"Checkpoint 2: owner confirms<br/>tiers, clusters, Do-Not-Chase"}}
  C2 --> S5["Step 5: growth-propose site-wide<br/>DRAFT proposals"]
  S5 --> S6(["Step 6: Hand back<br/>index first, then owner questions"])
```

---

### Keyword Research

`seo-direction` finds keywords with real demand; it does not only qualify GSC queries. Never invent a keyword, volume, or KD.

1. **Seeds:** GSC queries, `.agents/product-marketing.md`, competitor dossiers, and owner-named terms.
2. **Expand with `audithelm_keyword_ideas`:** `seeds` (max 20 per call), `site` (falling back to `seeds` with top pages/services on `unknown_action`), and `competitor_ranked` + `gap` modes for the top 3 competitors.
3. **Supplement & classify intent:** Google autocomplete, People Also Ask, and live top-10 Google results for the target `market` via `web-research-mcp` to record the 3 C's and intent (`informational`, `commercial`, `transactional`, `navigational`, `local`, or `mixed`; re-checked every 90 days; mismatches go to `Do-Not-Chase`).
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
- **Plain-language proposals & `proposals/README.md`:** `## Summary`, `## Problem & Evidence`, and `## Proposed Change` use short plain sentences with explained terms and units; tool names, file paths, IDs, and Pass A/B/C details live in `## Builder Notes`. `growth-propose`, `growth-execute`, and `growth-measure` regenerate `proposals/README.md` (`ID`, `Title`, `Status`, `Type`, `Goal Metric`, `Score`, `Depends on`, `Link`) after each status change.
- **Proposal types (`Type:`):** `template-update`, `tier1-page-optimize`, `tier2-page-refresh`, `new-page`, `tech-seo`, `cro-update` (one conversion change), `off-site` (owner actions outside the site; `growth-execute` never runs it), and `tracker-task` (team work outside the site such as CRM or process changes; uses `Tracker Type` and `Owner steps:`; `growth-execute` never runs it).
- **AuditHelm findings (`site-wide` and `audithelm` scopes):** reads `audithelm_triage` and `audithelm_requirements`, saves raw JSON to `.palsync/growth-data/<YYYY-MM-DD>/`, checks `.palsync/growth-ignored-findings.json` (re-checks after 90 days) and live pages before keeping a finding (recording disproved findings in `.palsync/growth-ignored-findings.json`), and writes one proposal per current, non-`information`, not-`Do-Not-Chase` finding with no duplicate `- **AuditHelm Finding:** <id>`. It maps category to `Type`, sets Impact `5`/`4`/`3` by priority and Confidence `5`, and turns `gsc-*` findings into "investigate in seo-direction" while routing `search-traffic-drop` findings to the `decay` scope. It never calls `audithelm_update_finding`.
- **`new-page` blueprints (`BLUEPRINTS.md`):** `landing-service`, `comparison`, `guide-aeo`, `alternatives`, `integration`, `use-case`, `pricing`, plus the 5-step Mechanical Wiring Checklist; `comparison` and `alternatives` need a `<90`-day competitor dossier.
- **Scores & forecasts:** every proposal records `Score = Impact × Confidence ÷ Effort`, `Success Metric`, `Forecast`, `Baseline`, `Measure After` (default `28 days`, owner-adjustable), `Strategy Date`, and blank `Published:`.
- **Dependencies, `REJECTED` & safe delete:** open proposals are checked for overlaps and linked with `Depends on:`. Prefer `REJECTED` (with `Rejected Reason` starting with `false positive:`, `duplicate of NNN:`, or `out of scope:`) over deleting files. Re-proposing a rejected idea needs new evidence and `Supersedes:`. Delete files only via `growth-propose delete NNN` (refuses `SHIPPED_TEST` or later, cleans all references, logs to `Decision Log`, never reuses `NNN`). `growth-execute` stops unless every dependency is `SHIPPED_TEST`, `PUBLISHED`, `MEASURED`, or `OWNER_DONE`, and stops on any `Stale:` line.
- **Backup, baseline & retries:** `growth-execute` copies existing `Scoped Files` to `.palsync/growth-runs/NNN-before/` and saves Lighthouse scores before Pass A. Any category more than **5 points** below baseline fails gate 5. Each gate allows **3** attempts; on the 3rd failure it restores the backup, deletes new files, undoes `new-page` wiring, re-pushes, keeps `APPROVED`, and writes `Result: FAILED at gate N`.
- **Learning loop:** `growth-measure` appends one `Calibration` row per measured `Type` to `STRATEGY.md -> Decision Log`. The next `growth-propose` run reads it plus `## Tested Learnings`: a `Type` with `Y >= 3` and `X/Y < 50%` lowers `Confidence` by 1 (minimum 1), and a measured `loss` for the same change and page type is not re-proposed without new evidence.
- **Execute gates:** run each eligible `APPROVED` on-site proposal (with no `Stale:` line) through `SEO -> Copy -> Design` lanes. The Copy lane creates/reads a `.palsync/growth-briefs/NNN-<slug>.md` brief from live top-10 results for `new-page`, `tier1-page-optimize`, and `tier2-page-refresh` with copy changes. Push to the **test instance** with `pal_push`, then pass `seoLocal`, `preview` + `impeccable detect`, `seo-verify`, `pal-growth seo audit` Lighthouse scores (5-point regression check), `1440px`/`768px`/`390px` `screenshot`, and `regression`/`completionGate`. The 3rd failure restores the backup and keeps `APPROVED`. Skip Pass B when the proposal marks the change as technical-only (see `skills/growth-execute/SKILL.md`).
- **Profile change:** `STRATEGY.md` records `Profile confirmedAt` from `.palsync/growth-profile.json`. When the profile stamp is newer or missing, `seo-direction` re-scores all clusters, including `do-not-chase` rows (free), logs each move, and switches playbook section if `businessType` changed. `growth-propose` and `growth-execute` stop until the stamp matches.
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
| `.palsync/growth-checklist.md` | Playbook checklist state (`open` / `done` / `N/A`, with evidence and date). `seo-direction`, `seo-verify`, and `growth-measure` tick items only with evidence. | **Commit** |
| `.palsync/indexnow.json` | IndexNow key (`{ key, keyLocation, createdAt }`; 32-character hex, a public value, not a secret). The site serves it at `/<key>.txt` through a workflow route that `growth-execute` adds as a scoped change. `pal-growth seo indexnow` reads it, checks the key route on production with one GET, and submits only changed production URLs after owner approval (never a test instance). Record the key owner in the Account register sheet. | Commit |
| `.palsync/growth-reports/` | Monthly client scorecards (`YYYY-MM.md`) from `growth-report`, in playbook 6.6 order. Each number names its source and period; a missing source prints `no data: <reason>`. QA sign-off stays empty for the owner. | Commit |
| `.palsync/growth-worksheets/` | Filled playbook sheets (`<sheet-slug>.md`), one per sheet that a skill filled. Never passwords or keys. | **Commit** |
| `.agents/competitors/landscape-YYYY-MM-DD.md` | Cross-competitor landscape report (per-competitor dossiers stay at `.agents/competitors/<slug>.md`). | **Commit** |
