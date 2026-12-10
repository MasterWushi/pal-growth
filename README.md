# pal-growth

Standalone, zero-touch SEO, CRO, competitor research, and web design workflow overlay for [`contractpal/palsync`](https://github.com/contractpal/palsync) (`v0.30.0` baseline). It installs into any `palsync` (CloudPiston PalBuilder) workspace without modifying or forking `palsync`. It also ships the SEO/AuditHelm runtime moved out of palsync: the `pal-growth-mcp` MCP server (`pal_seo_audit`, `pal_seo_check`, and the lazily added `audithelm_*` tools) and the `pal-growth` CLI (`seo`, `seo-audit`, `audithelm`).

## Goal

All work must raise search **clicks** or **conversions** from those clicks. Until a first-party analytics source is configured, read clicks from the AuditHelm GSC site total (never a sum of the capped rows) and conversions from the search leads the owner reports for the same period (self-reported "How did you hear about us?"), then compute conversion rate as search leads ÷ GSC clicks.

---

## Flows at a Glance

```mermaid
flowchart LR
  INST["bin/install.sh<br/>then restart session"] --> INIT(["/growth-init<br/>one-time onboarding"])
  INIT --> DIR
  subgraph LOOP["Sprint loop"]
    DIR(["seo-direction<br/>refresh STRATEGY.md<br/>requalify after profile change"]) --> PROP(["growth-propose<br/>DRAFT proposals"])
    PROP --> TRI{{"Owner triage"}}
    TRI -->|"on-site: APPROVED"| EXE(["growth-execute<br/>SHIPPED_TEST"])
    TRI -->|"off-site / tracker-task: APPROVED"| OWN{{"Owner/team does Owner steps<br/>OWNER_DONE"}}
    TRI -->|"reject: REJECTED"| REJ{{"Terminal: no execute,<br/>no measure"}}
    EXE --> PUB{{"Owner publishes<br/>in PalBuilder"}}
    PUB -->|"production check match"| MEA(["growth-measure<br/>after Measure After"])
    OWN --> MEA
    MEA -.->|"Calibration rows and Tested Learnings"| PROP
    MEA -->|"next sprint"| DIR
  end
```

Each skill writes only in its own lane. Only `growth-execute` edits site code, and only the proposal's `Scoped Files`.

| Skill | Writes |
| --- | --- |
| `growth-init` | `.palsync/growth-init.md`, `.palsync/growth-profile.json`, `.palsync/seo-context.md` |
| `seo-direction` | `STRATEGY.md`, `.palsync/growth-keywords.json`, `.palsync/growth-data/`, `Stale:` flags in open proposals |
| `growth-propose` | `proposals/NNN-<slug>.md`, `proposals/README.md`, `.palsync/growth-ignored-findings.json` (and `Decision Log` on `delete NNN`) |
| `growth-execute` | `Scoped Files`; `.palsync/growth-runs/`; `.palsync/growth-briefs/`; proposal status, receipt, `proposals/README.md` |
| `growth-measure` | `## Measurement`, `## Tested Learnings`, `Calibration` rows, revert proposal, `proposals/README.md` |
| `growth-export` | `.palsync/growth-data/exports/issues-<date>.xlsx` (tracker import sheet) |
| `growth-report` | `.palsync/growth-reports/YYYY-MM.md` (monthly scorecard) |

---

## What Gets Installed

`bin/install.sh` runs from the root of a target `palsync` workspace and installs:

1. **Pruned `impeccable` skills** (`npx impeccable install --scope=project --providers="$PAL_GROWTH_PROVIDERS"`). Unsupported `live*`, `generate*`, `craft*`, and `*native*` references and their `routing.md` lines are pruned.
2. **10 cherry-picked `coreyhaines31/marketingskills` skills** (via `npx skills add`): `product-marketing`, `cro`, `copywriting`, `copy-editing`, `competitor-profiling`, `competitors`, `content-strategy`, `link-building`, `directory-submissions`, `free-tools`. `ab-testing`, `conversion-tracking`, `ai-seo`, `seo-audit`, `schema`, and `programmatic-seo` are intentionally excluded, and GA4, analytics/tracking setup, `ab-testing`, and `conversion-tracking` references are pruned after install.
3. **7 custom `pal-growth` skills**, copied to `.agents/skills/<name>` with `.claude/skills/<name>` symlinks:
   - `growth-init` — first-run onboarding (`/growth-init`) that resumes after a stop and ends at the proposal index. Never runs `growth-execute`.
   - `seo-direction` — writes `STRATEGY.md` from the matching `PLAYBOOKS.md` section, AuditHelm telemetry, keyword research, live-SERP intent (3 C's), winnability (`1-5`), 1-2 keyword mapping (`Keyword Map`, `Hubs`), cannibalization confirmation/fixes, and 80/20 tiers, scoring Business Relevance (`<60/100` -> `Do-Not-Chase`), and flags touched open `DRAFT`/`APPROVED` proposals with `- **Stale:**` when strategy changes.
   - `growth-propose` — read-only Stage 1 discovery that writes atomic, scored, forecast-backed `DRAFT` proposals (with `Strategy Date`, `Primary Keyword`, `Secondary Keyword`, and `Winnability`-based `Confidence`; refuses keyword overlaps with `Keyword Map`); loads `link-building` and `directory-submissions` only for `links`, `content-strategy` only for hub/new-page planning, and `free-tools` only for a free-tool `new-page` (`palsync` and `pal-growth` rules win when they conflict); `site-wide` and `audithelm` scopes check `.palsync/growth-ignored-findings.json` (90-day recheck) and live pages before keeping `audithelm_triage` findings, never call `audithelm_update_finding`, support `audit` (cross-proposal check including keyword conflicts), `import` (turn an external file/list into checked `DRAFT` proposals with `Source`), `snippets` (positions 1–7 title/meta rewrites), `decay` (click-loss comparison across saved GSC snapshots), `cannibalization` (competing URL fixes), `links` (off-site prospect lists without paid links/swaps/networks), and safe `delete NNN`, rank work for low-click sites (`<100` clicks/28d: commercial pages with briefs -> `links` -> `snippets`/`decay`), and report `Stale:` proposals.
   - `growth-execute` — Stage 2 runner for on-site `APPROVED` proposals (skips `off-site`/`tracker-task` and stops on `Stale:`): dependencies must be done, `Scoped Files` are backed up to `.palsync/growth-runs/NNN-before/`, Lighthouse baseline recorded, Copy lane creates/checks a `.palsync/growth-briefs/` content brief and Copy gate for keyword pages, test-instance push with `pal_push`, 3 attempts per gate, receipt recorded (`SHIPPED_TEST`). It is the only runner of `seo-fix`/`seo-autofix` (Pass A; never standalone) and the only caller allowed to use `audithelm_update_finding` — only inside the run, only for the proposal's `- **AuditHelm Finding:**` ids, `In progress` plus notes only.
   - `growth-measure` — measures `SHIPPED_TEST` / `PUBLISHED` / `OWNER_DONE` proposals after `Measure After` (default `28 days`), verifies the live production title, meta description, canonical, and `H1` against `NNN-protected.json`, computes the verdict on the proposal `Goal Metric`, assigns a verdict, writes `## Tested Learnings` only from confirmed wins or losses, and writes a DRAFT revert proposal (`Reverts:`) on a `loss`.
   - `growth-export` — read-only `/growth-export` that writes `DRAFT` proposals without a `Project Tracker ID` to an `.xlsx` in the tracker import format (`Issues` sheet). Asks for `Phase` and `Module` on every run, builds `Story` from `## Summary` (or plain `## Problem & Evidence` when `no Summary`), builds `Implementation` from `## Proposed Change` + `## Builder Notes` (or `Owner steps` for `off-site`/`tracker-task`), maps `Type` (Bug, Feature, Improvement, Suggestion, or `Tracker Type` for `tracker-task`) and `Estimate` (Effort 1-5 = 10-60 min), and needs `python3` with `openpyxl` in a temporary venv.
   - `growth-report` — read-only on site code and proposals; writes the monthly client scorecard to `.palsync/growth-reports/YYYY-MM.md` in playbook section 6.6 order (goal metric from owner answers, GSC site totals versus the prior `.palsync/growth-data/sc-totals-<periodEnd>.json` snapshot it saves each run, field Core Web Vitals, backlinks, proposal verdicts, checklist progress, data-fault dates, AI settings, next month). Prints `no data: <reason>` for missing sources, never writes `.xlsx`, and leaves `QA sign-off: <name> <date>` empty.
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

---

## MCP Server

`bin/pal-growth-mcp.js` serves the pal-growth tools over stdio (installed as `pal-growth-mcp`):

- `pal_seo_check` — offline checks on local source files (`lint`, `schema`, `drift`, `agentic`). No login, no lock, no push. A `drift` baseline must stay under the workspace's `.palsync/` directory (default `.palsync/seo-baseline.json`); any other path is rejected as an error.
- `pal_seo_reach` — read-only network check of one origin: per-bot `robots.txt` verdict and HTTP status (a 401/403/429/503 is `blocked`; a user-agent test does not prove a firewall rule), http/https and www/bare redirect variants (pass = one 301/308 hop to one final URL), and certificate days left (warn under 30, error under 7). Only the origin host and its www/bare pair, at most 1 request per second and 60 per run, no cookies.
- `pal_seo_depth` — offline click depth from local `pages/` links: depth from the home page, pages deeper than 3 clicks, and orphans (no inlink). Links that workflows build from data are not seen.
- `pal_seo_audit` — rendered-page SEO audit of the **last pushed** pal, plus advisory Lighthouse (`lighthouse:false` skips it). It needs the workspace login in `.palsync.json`.
- `audithelm_*` — the 18 AuditHelm bridge tools: `audithelm_clients`, `audithelm_triage`, `audithelm_striking_distance`, `audithelm_crawl_pages`, `audithelm_page_facts`, `audithelm_dataforseo`, `audithelm_keyword_metrics`, `audithelm_keyword_ideas`, `audithelm_update_finding`, `audithelm_recheck`, `audithelm_link_checks`, `audithelm_requirements`, `audithelm_reports`, `audithelm_search_console` (with `window`: `latest`/`prior`/`yoy`/`all`, devices/countries/search-appearance samples and brand split), `audithelm_gsc_daily`, `audithelm_index_status`, `audithelm_ai_visibility` (with the AI panel: `run.panel` `panelVersion`, per-engine `engineState`, and `results[]` with `promptId`, `brandNamed`, `brandCited`, `citedUrls[]`, `descriptionText`, `competitorsNamed[]`, `runAt`), and the paid `audithelm_backlinks` (cached 30 days; `refresh: true` calls the DataForSEO provider and costs about $0.024 plus $0.000036 per row — estimate the cost before a refresh). They register only when AuditHelm is configured (env vars, keychain login, or a workspace link). If the config appears mid-session, the server adds them after the next tool call and announces `tools/list_changed`.

The installer registers this server in `.mcp.json`, `.codex/config.toml`, and `.pi/mcp.json` (per `PAL_GROWTH_PROVIDERS`) by merging a `pal-growth` entry and keeping every other server. The workspace is `PAL_GROWTH_WORKSPACE` (written by the installer), else `PALSYNC_WORKSPACE`, else the process cwd.

**Shared pal lock:** `pal_seo_audit` needs the pal's server-side lock for the rendered preview, and palsync's own MCP server may hold the same per-user lock. The pal-growth server acquires no lock at startup and never releases the lock — no idle release, no release on exit signals, no release on client disconnect. Before every audit it also drops its own cached lock grant, so the audit asks the server again instead of skipping the lock call on a grant palsync may have released; the server re-grants the lock to the same user. This stops pal-growth from dropping a lock that palsync still caches as held, and from trusting a stale one.

**`pal_testing` is per process:** `pal_testing(false)` in palsync's server only stops palsync's own runtime tools in that process; palsync does not persist the flag in the workspace. It does not stop `pal-growth`'s `pal_seo_audit`. pal-growth has no testing toggle; pass `lighthouse:false`, or do not call the audit.

## CLI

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

## AuditHelm Credentials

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

## Installation & Updates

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

## Environment Variables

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

## First-Run Onboarding Order

**Run `/growth-init`** once after `bin/install.sh` finishes and the session restarts. It loads each sub-skill, records progress in `.palsync/growth-init.md`, and on a rerun skips complete steps. A rerun never pays for keywords again.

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

1. **Step 0 — Preflight:** Confirms the `pal_*` and `audithelm_*` tools (runs `audithelm-init` if unlinked), gets the client id, and checks Search Console with `audithelm_striking_distance` `{"minImpressions":0,"minPos":0,"maxPos":100}`. It checks the keyword tools, states the monthly spend cap, and checks git: asks once for `git init` + first commit if no `.git`, or verifies `.gitignore` (`.palsync/growth-data/`, `.palsync/growth-runs/`) and tracked `proposals/` / `STRATEGY.md` when `.git` exists. No rows: connect Search Console in AuditHelm and rerun.
2. **Step 0b — Business profile (`.palsync/growth-profile.json`):** Asks one grouped question for `businessType` (`b2b-saas`, `local-service`, `ecommerce`, `professional-services`, `publisher`, `other`), `salesMotion`, `primaryConversion`, `market` (`level` + `value`), and optional `dealSize`, writes the file, and says to commit it. It then copies `CHECKLIST.template.md` to `.palsync/growth-checklist.md` when that file is missing (only the Appendix A section for the business type, plus A.7 for multi-language or multi-region sites).
3. **Step 1 — Product-marketing context (`product-marketing`):** Writes `.agents/product-marketing.md` with ICP, offers, pricing, verified proof, Voice-of-Customer objections, and competitors. **Checkpoint 1:** confirm pricing, proof, and market.
4. **Step 2 — Brand & design context (`/impeccable init` or `/impeccable document`):** Writes `PRODUCT.md` and `DESIGN.md` with brand tone, visual tokens, and component patterns only.
5. **Step 3 — Dated competitor dossiers (`competitor-profiling` + `web-research-mcp`):** Writes `.agents/competitors/<slug>.md` with sourced facts, dated `<90` days old (and `.agents/competitors/landscape-YYYY-MM-DD.md` for the cross-competitor landscape report).
6. **Step 4 — SEO direction & keyword research (`seo-direction`):** Reads only the matching `PLAYBOOKS.md` section, pulls telemetry, runs [keyword research](#keyword-research), scores Business Relevance, validates SERPs and AI visibility, maps tiers, writes `STRATEGY.md`, and fills `.palsync/seo-context.md` placeholders. **Checkpoint 2:** confirm tiers, top clusters, and `Do-Not-Chase`.
7. **Step 5 — First Stage 1 proposals (`growth-propose`, scope `site-wide`):** Writes atomic, scored, forecast-backed `DRAFT` files.
8. **Step 6 — Hand back:** Shows the score-sorted proposal index, then open `Owner decision needed:` questions. Set approved on-site proposals to `- **Status:** APPROVED` and run `growth-execute` one at a time.

---

## Keyword Research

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

## Proposals, Blueprints & Lifecycle

- **One problem, one decision:** each `proposals/NNN-<slug>.md` holds one root cause and one change you can approve or reject alone. One proposal can touch many pages when one root cause causes the problem on all of them.
- **Plain-language proposals & `proposals/README.md`:** `## Summary`, `## Problem & Evidence`, and `## Proposed Change` use short plain sentences with explained terms and units; tool names, file paths, IDs, and Pass A/B/C details live in `## Builder Notes`. `growth-propose`, `growth-execute`, and `growth-measure` regenerate `proposals/README.md` (`ID`, `Title`, `Status`, `Type`, `Goal Metric`, `Score`, `Depends on`, `Link`) after each status change.
- **Proposal types (`Type:`):** `template-update`, `tier1-page-optimize`, `tier2-page-refresh`, `new-page`, `tech-seo`, `cro-update` (one conversion change), `off-site` (owner actions outside the site; `growth-execute` never runs it), and `tracker-task` (team work outside the site such as CRM or process changes; uses `Tracker Type` and `Owner steps:`; `growth-execute` never runs it).
- **AuditHelm findings (`site-wide` and `audithelm` scopes):** reads `audithelm_triage` and `audithelm_requirements`, saves raw JSON to `.palsync/growth-data/<YYYY-MM-DD>/`, checks `.palsync/growth-ignored-findings.json` (re-checks after 90 days) and live pages before keeping a finding (recording disproved findings in `.palsync/growth-ignored-findings.json`), and writes one proposal per current, non-`information`, not-`Do-Not-Chase` finding with no duplicate `- **AuditHelm Finding:** <id>`. It maps category to `Type`, sets Impact `5`/`4`/`3` by priority and Confidence `5`, and turns `gsc-*` findings into "investigate in seo-direction" while routing `search-traffic-drop` findings to the `decay` scope. It never calls `audithelm_update_finding`.
- **`new-page` blueprints (`BLUEPRINTS.md`):** `landing-service`, `comparison`, `guide-aeo`, `alternatives`, `integration`, `use-case`, `pricing`, plus the 5-step Mechanical Wiring Checklist; `comparison` and `alternatives` need a `<90`-day competitor dossier.
- **Scores & forecasts:** every proposal records `Score = Impact × Confidence ÷ Effort`, `Success Metric`, `Forecast`, `Baseline`, `Measure After` (default `28 days`, owner-adjustable), `Strategy Date`, and blank `Published:`.
- **Dependencies, `REJECTED` & safe delete:** open proposals are checked for overlaps and linked with `Depends on:`. Prefer `REJECTED` (with `Rejected Reason` starting with `false positive:`, `duplicate of NNN:`, or `out of scope:`) over deleting files. Re-proposing a rejected idea needs new evidence and `Supersedes:`. Delete files only via `growth-propose delete NNN` (refuses `SHIPPED_TEST` or later, cleans all references, logs to `Decision Log`, never reuses `NNN`). `growth-execute` stops unless every dependency is `SHIPPED_TEST`, `PUBLISHED`, `MEASURED`, or `OWNER_DONE`, and stops on any `Stale:` line.
- **Backup, baseline & retries:** `growth-execute` copies existing `Scoped Files` to `.palsync/growth-runs/NNN-before/` and saves Lighthouse scores before Pass A. Any category more than **5 points** below baseline fails gate 5. Each gate allows **3** attempts; on the 3rd failure it restores the backup, deletes new files, undoes `new-page` wiring, re-pushes, keeps `APPROVED`, and writes `Result: FAILED at gate N`.
- **Learning loop:** `growth-measure` appends one `Calibration` row per measured `Type` to `STRATEGY.md -> Decision Log`. The next `growth-propose` run reads it plus `## Tested Learnings`: a `Type` with `Y >= 3` and `X/Y < 50%` lowers `Confidence` by 1 (minimum 1), and a measured `loss` for the same change and page type is not re-proposed without new evidence.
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

## Data, Analytics & Measurement

- **Analytics rule:** Never add analytics or tracking tags or tools, do not use third-party analytics data (for example GA4), and never install or reference `ab-testing` or `conversion-tracking`.
- **First-party analytics:** `growth-measure` reads conversions from the owner's first-party source once its contract is recorded. Until then, measurement uses AuditHelm GSC, AI visibility, and owner-supplied self-reported attribution, and states the gap.
- **Production check & caps:** before the clock starts, `growth-measure` compares the live title, meta description, canonical, and `H1` with `.palsync/growth-runs/NNN-protected.json` (`match | mismatch (<fields>) | not checked (<exact error>)`); a mismatch keeps `SHIPPED_TEST`. AuditHelm GSC keeps at most **25 top queries**, **25 top pages**, and **100 query/page pairs** per 28-day period (ending 3 days before sync); outside those caps, record `no data: outside AuditHelm caps` and mark `inconclusive`. GSC comparisons never span the late-2025 `&num=100` change.
- **AI snapshot:** the panel `runAt` date from `audithelm_ai_visibility` must be on or after `Published:`; otherwise record `no data: AI snapshot <date> predates publish`, assign `inconclusive`, and set the next monthly `Next Check:`. Compare only within one `panelVersion`.
- **AI visibility panel:** `templates/WORKSHEETS.template.md -> ## AI panel prompts` holds up to 20 owner-approved prompts (brand, category, comparison, problem) from `.agents/product-marketing.md` customer words. `seo-geo` reads the panel with `audithelm_ai_visibility` and reports per engine named, cited, accurate (`descriptionText` against the brand facts sheet), and competitors named; an engine with `engineState: "unsupported"` prints `no data: engine not supported`. A change starts a new panel version; never compare results across versions. `growth-report` prints the panel summary in place of the old AI visibility `no data` line. A manual panel refresh is paid (target at most $2 per client per month inside the workspace cap): give the cost estimate first; the monthly panel run needs no extra approval.

---

## Recurring Sprint Loop (5 Steps)

1. **Refresh telemetry, keywords & stale context (`seo-direction`):** Refresh any dossier older than 90 days and re-run `seo-direction` against latest AuditHelm telemetry, AI visibility, and SERP checks to update `STRATEGY.md`. It pays only for new seeds, competitors, owner terms, or results older than 90 days, re-scores all clusters free if the profile stamp is newer or missing, and flags touched open `DRAFT`/`APPROVED` proposals with `- **Stale:**` when strategy changes. Commit the keyword store.
2. **Discover & propose (`growth-propose`):** Run scoped read-only audits (`site-wide`, `template:<name>`, `url:<path>`, `new-pages`, `audithelm`, `audit`, `import`, `snippets`, `decay`, `cannibalization`, or `links`) guided by `PLAYBOOKS.md` and filtered by `STRATEGY.md -> Do-Not-Chase` and `.palsync/growth-ignored-findings.json`. For sites with little data (`<100` clicks/28d), rank commercial pages with briefs before `links`, then `snippets` and `decay` (`decay` writes `skipped: not enough history` until 2+ saved snapshots exist). It applies the latest `Calibration` row and `## Tested Learnings`, writes scored `DRAFT` proposals with `Strategy Date`, reports any `Stale:` proposals, and ends with the due reminder.
3. **Human triage & approval:** Review `DRAFT` proposals, answer `Owner decision needed:` questions, confirm or reject any `Stale:` proposals, add guidance under `## Approval Notes`, and set selected proposals to `- **Status:** APPROVED` (or `- **Status:** REJECTED` with `Rejected Reason`). For `off-site` and `tracker-task`, do the `Owner steps:`, then set `OWNER_DONE` and `- **Published:**`.
4. **Execute & verify on the test instance (`growth-execute`):** Run each eligible `APPROVED` on-site proposal (with no `Stale:` line) through `SEO -> Copy -> Design` lanes (Copy lane creates/reads a `.palsync/growth-briefs/NNN-<slug>.md` brief from live top-10 results for `new-page`, `tier1-page-optimize`, and `tier2-page-refresh` with copy changes). Push to the **test instance** with `pal_push`, then pass `seoLocal`, `preview` + `impeccable detect`, `seo-verify`, `pal-growth seo audit` Lighthouse scores (5-point regression check), `1440px`/`768px`/`390px` `screenshot`, and `regression`/`completionGate`. The 3rd failure restores the backup and keeps `APPROVED`.
5. **Publish & measure (`growth-measure`):** Publish verified test changes in PalBuilder. `growth-measure` asks for publish dates, runs the production check, then after `Measure After` (default **28 days**) compares telemetry and confounders against `Forecast`. It sets `MEASURED` with `win` / `neutral` / `loss` / `inconclusive`, logs to `STRATEGY.md -> Decision Log`, writes `## Tested Learnings` **only** from confirmed wins or losses, appends one `Calibration` row per `Type`, and writes a DRAFT revert proposal (`Reverts:`) on a `loss`.

---

## Companion & Workspace Files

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
