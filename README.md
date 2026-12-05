# pal-growth

Standalone, zero-touch SEO, CRO, competitor research, and web design workflow overlay for [`contractpal/palsync`](https://github.com/contractpal/palsync) (`v0.30.0` baseline).

`pal-growth` installs cleanly into any existing `palsync` (CloudPiston PalBuilder) workspace without modifying or forking `palsync`.

---

## Flows at a Glance

You install once, onboard once, and then repeat the sprint loop. Rounded nodes are skills. Hexagons are owner steps.

```mermaid
flowchart LR
  INST["bin/install.sh<br/>then restart session"] --> INIT(["/growth-init<br/>one-time onboarding"])
  INIT --> DIR
  subgraph LOOP["Sprint loop"]
    DIR(["seo-direction<br/>refresh STRATEGY.md<br/>requalify after profile change"]) --> PROP(["growth-propose<br/>DRAFT proposals"])
    PROP --> TRI{{"Owner triage"}}
    TRI -->|"on-site: APPROVED"| EXE(["growth-execute<br/>SHIPPED_TEST"])
    TRI -->|"off-site: APPROVED"| OWN{{"Owner does Owner steps<br/>OWNER_DONE"}}
    TRI -->|"reject: REJECTED"| REJ{{"Terminal: no execute,<br/>no measure"}}
    EXE --> PUB{{"Owner publishes<br/>in PalBuilder"}}
    PUB -->|"production check match"| MEA(["growth-measure<br/>after Measure After"])
    OWN --> MEA
    DIR -.-> DUE["Due reminder: N proposals<br/>due for measurement,<br/>run /growth-measure"]
    PROP -.-> DUE
    MEA -.->|"Calibration rows and Tested Learnings"| PROP
    MEA -->|"next sprint"| DIR
  end
```

### Who Reads and Writes What

Each skill writes only in its own lane. Only `growth-execute` edits site code, and only the proposal's `Scoped Files`.

| Skill | Reads | Writes |
| --- | --- | --- |
| `growth-init` | Runs the sub-skills below in order | `.palsync/growth-init.md`, `.palsync/growth-profile.json`, `.palsync/seo-context.md` (if it holds placeholders) |
| `seo-direction` | `.palsync/growth-profile.json` (`confirmedAt`), one `PLAYBOOKS.md` section, `.agents/product-marketing.md`, `.agents/competitors/`, `STRATEGY.md` (`Profile confirmedAt`), AuditHelm, `web-research-mcp` | `STRATEGY.md` (including `Profile confirmedAt`), `.palsync/growth-keywords.json`, `.palsync/growth-data/` |
| `growth-propose` | Profile, playbook section, `STRATEGY.md` (`Profile confirmedAt`, latest `Calibration` rows), `.agents/product-marketing.md` (`## Tested Learnings`), `PRODUCT.md`, `DESIGN.md`, dossiers, open and `REJECTED` proposals, test-instance screenshots | `proposals/NNN-<slug>.md` (with `Learning applied:` when a learning applies), `proposals/.work/` |
| `growth-execute` | One `APPROVED` proposal, its `Depends on:` proposals, profile, playbook section, `STRATEGY.md` (`Profile confirmedAt`), `.agents/product-marketing.md`, `PRODUCT.md`, `DESIGN.md`, dossiers | `Scoped Files` in `pages/`, `fragments/`, `styles/`, `workflows/`, `pal.json`, `sitemap.xml`; `.palsync/growth-runs/` (`NNN-before/` backups, Lighthouse baselines, `NNN-protected.json`); proposal status and `## Verification Receipt`; `STRATEGY.md -> Decision Log` |
| `growth-measure` | Shipped proposals (never `REJECTED`), profile, AuditHelm GSC and AI visibility, owner attribution answers, live production HTML | Proposal status, `Published:`, `## Measurement`; new `proposals/NNN-revert-<slug>.md` on `loss`; `STRATEGY.md -> Decision Log` (including `Calibration` rows); `## Tested Learnings` (`win` / `loss` only); `.palsync/growth-data/` |

---

## What Gets Installed

Running `bin/install.sh` from the root of a target `palsync` workspace installs and configures:

1. **Pruned `impeccable` skills** (project-scoped via `npx impeccable install --scope=project --providers="$PAL_GROWTH_PROVIDERS" --yes --force`):
   - Automatically prunes unsupported `live*.md`, `generate*.md`, `craft*.md`, and `*native*.md` references and strips `live`, `generate`, and `craft` lines from `routing.md` across `.claude/skills/impeccable`, `.agents/skills/impeccable`, and `.pi/skills/impeccable`.
2. **6 cherry-picked `coreyhaines31/marketingskills` skills** (installed via `npx skills add`; `ab-testing` and `conversion-tracking` are intentionally excluded):
   - `product-marketing`
   - `cro`
   - `copywriting`
   - `copy-editing`
   - `competitor-profiling`
   - `competitors`
3. **5 custom `pal-growth` skills** (copied into `.agents/skills/<name>` with `.claude/skills/<name>` symlinks to `../../.agents/skills/<name>`):
   - `growth-init` — first-run onboarding in one command (`/growth-init`). Confirms the business profile first, loads each sub-skill in order, resumes where a past run stopped, and stops at the first proposal index. Never runs `growth-execute`.
   - `seo-direction` — loads the matching `PLAYBOOKS.md` section, pulls AuditHelm telemetry into `.palsync/growth-data/`, runs keyword discovery and validation (`audithelm_keyword_ideas` + `audithelm_keyword_metrics`), scores 4-part Business Relevance (`<60/100` -> `Do-Not-Chase`), inspects live SERPs and AI visibility (`web-research-mcp`), maps 80/20 tiers, and writes `STRATEGY.md`.
   - `growth-propose` — Stage 1 read-only discovery guided by `PLAYBOOKS.md` and `STRATEGY.md`, generating atomic, scored, forecast-backed proposals (`- **Status:** DRAFT`) in `proposals/NNN-<slug>.md`. Its `site-wide` and `audithelm` scopes also seed proposals from `audithelm_triage` findings (filtered, deduped by `- **AuditHelm Finding:**`, mapped to a `Type`); it never calls `audithelm_update_finding`.
   - `growth-execute` — Stage 2 runner for on-site proposals whose `**Status:**` value is `APPROVED` (never `off-site` or `REJECTED`), using sequential `SEO -> Copy -> Design` lanes. Stops unless every `Depends on:` proposal is done, backs up `Scoped Files` to `.palsync/growth-runs/NNN-before/`, records a Lighthouse baseline, pushes to the test instance via `pal_push`, allows 3 attempts per gate (the 3rd failure restores the backup), and records a GSC baseline receipt (`SHIPPED_TEST`).
   - `growth-measure` — post-publish measurement loop (`/growth-measure`). Checks `SHIPPED_TEST` / `PUBLISHED` / `OWNER_DONE` proposals after `Measure After` (default `28 days`), verifies the live production title, meta description, canonical, and `H1` against `NNN-protected.json` (read-only), accounts for confounders and AuditHelm caps, compares observed results against `Forecast`, assigns a verdict (`win` / `neutral` / `loss` / `inconclusive`), writes `## Tested Learnings` only from confirmed wins or losses, and on a `loss` writes a DRAFT revert proposal (`Reverts:`).
4. **5 workspace templates** copied into `.agents/growth-templates/`:
   - `CLAUDE.growth.md` — managed `CLAUDE.md` rules block (`<!-- pal-growth:start -->` ... `<!-- pal-growth:end -->`).
   - `STRATEGY.template.md` — structured `STRATEGY.md` layout (tiers, `Keyword Universe`, `Do-Not-Chase`, competitor gaps, internal links, backlog, `Decision Log`, `Off-Site & AI Visibility`).
   - `PROPOSAL.template.md` — atomic proposal format with `Score`, `Success Metric`, `Forecast`, `Baseline`, `Measure After`, `Published`, `Verification Receipt`, and `Measurement`.
   - `BLUEPRINTS.md` — 7 locked `new-page` blueprints (`landing-service`, `comparison`, `guide-aeo`, `alternatives`, `integration`, `use-case`, `pricing`) + 5-step Mechanical Wiring Checklist.
   - `PLAYBOOKS.md` — cited evidence playbooks per business type (`b2b-saas`, `local-service`, `ecommerce`, `professional-services`, `publisher`, and `generic` for `other`).
5. **`CLAUDE.md` managed block**:
   - Idempotently injects or updates the `<!-- pal-growth:start -->` ... `<!-- pal-growth:end -->` rules block without disturbing existing repository instructions.
6. **`proposals/` directory**:
   - Created if missing to hold atomic CRM Project Tracker proposals (`proposals/NNN-<slug>.md`).

---

## Installation & Updates

```mermaid
flowchart LR
  C{{"Commit the target workspace"}} --> I["bin/install.sh<br/>from the workspace root"]
  I --> P["impeccable, pruned"]
  I --> M["6 marketing skills"]
  I --> S["5 pal-growth skills<br/>+ .claude/skills symlinks"]
  I --> T[".agents/growth-templates/"]
  I --> B["CLAUDE.md managed block"]
  I --> D["proposals/"]
  P & M & S & T & B & D --> R{{"Restart the agent session"}}
  R --> G(["/growth-init"])
```

> **Commit first.** Commit the target workspace before you install (or run `git init && git add -A && git commit -m baseline` if it is not a git repository). The installer changes `CLAUDE.md`, `.agents/`, `.claude/`, and `.pi/`; a commit lets you roll these changes back. `bin/install.sh` prints a warning when the workspace has no `.git`.

One-shot install from the root of your target `palsync` workspace (clone, install, clean up):

```bash
cd /path/to/your-palsync-site
git clone --depth 1 https://github.com/MasterWushi/pal-growth.git /tmp/pal-growth && /tmp/pal-growth/bin/install.sh && rm -rf /tmp/pal-growth
```

Or, with a kept local clone:

```bash
cd /path/to/your-palsync-site
/path/to/pal-growth/bin/install.sh
```

**After install, restart the agent session** so that `/` lists the new skills (`/growth-init`, `/seo-direction`, `/growth-propose`, `/growth-execute`, `/growth-measure`, and the marketing skills). `/impeccable` is one menu entry: `init`, `document`, `critique`, `polish`, `layout`, ... are arguments to it (for example `/impeccable init`), not separate skills.

> **Updates:** Re-running `bin/install.sh` is the **only supported update path** for `pal-growth` and its upstream skills. Do not run standalone `impeccable update` or `skills update` directly, as `bin/install.sh` re-applies `impeccable` pruning, keeps only the 6 allowed `marketingskills`, refreshes the 5 custom skills and `.agents/growth-templates/`, and updates the `CLAUDE.md` managed block idempotently.

---

## Environment Variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `PAL_GROWTH_PROVIDERS` | `claude,codex,pi` | Comma-separated provider harnesses passed to `impeccable install --providers` and mapped to `skills add -a` (`claude` maps to `claude-code`, `gemini` to `gemini-cli`, `copilot` to `github-copilot`). |
| `PAL_GROWTH_DIR` | Auto-detected from `bin/install.sh` path | Override the source `pal-growth` repository directory containing `skills/` and `templates/`. |

Example with custom providers:

```bash
PAL_GROWTH_PROVIDERS="claude,codex" /path/to/pal-growth/bin/install.sh
```

---

## First-Run Onboarding Order

**Run `/growth-init`** once in a new `palsync` workspace after `bin/install.sh` finishes and the agent session restarts. It loads each sub-skill (it never does a step from memory), records progress in `.palsync/growth-init.md`, and on a rerun skips each step whose artifact is complete. A rerun never pays for keywords again.

```mermaid
flowchart TD
  A(["/growth-init"]) --> S0["Step 0: Preflight<br/>pal_* and audithelm_* tools, client id"]
  S0 --> GSC{"Search Console<br/>returns rows?"}
  GSC -->|"no"| H0{{"STOP: connect Search Console<br/>in AuditHelm UI, then rerun"}}
  GSC -->|"yes"| S0b["Step 0b: Business profile<br/>.palsync/growth-profile.json"]
  S0b --> PB{"businessType"}
  PB -->|"b2b-saas"| PBS["b2b-saas playbook"]
  PB -->|"local-service"| PBL["local-service playbook"]
  PB -->|"ecommerce"| PBE["ecommerce playbook"]
  PB -->|"professional-services"| PBP["professional-services playbook"]
  PB -->|"publisher"| PBU["publisher playbook"]
  PB -->|"other"| PBG["generic playbook"]
  PBS & PBL & PBE & PBP & PBU & PBG --> S1["Step 1: product-marketing<br/>.agents/product-marketing.md"]
  S1 --> C1{{"Checkpoint 1: owner confirms<br/>pricing, proof, market"}}
  C1 --> S2["Step 2: /impeccable init or document<br/>PRODUCT.md and DESIGN.md"]
  S2 --> S3["Step 3: competitor-profiling<br/>dated competitor dossiers"]
  S3 --> S4["Step 4: seo-direction<br/>STRATEGY.md and keyword store"]
  S4 --> C2{{"Checkpoint 2: owner confirms<br/>tiers, clusters, Do-Not-Chase"}}
  C2 --> S5["Step 5: growth-propose site-wide<br/>DRAFT proposals"]
  S5 --> S6(["Step 6: Hand back<br/>index first, then owner questions"])
```

On a rerun, `/growth-init` skips each step whose artifact is complete. It never runs `growth-execute`.

What `/growth-init` does, in order:

1. **Step 0 — Preflight:** Confirms the `pal_*` and `audithelm_*` MCP tools (runs `audithelm-init` if AuditHelm is not linked), gets the client id, and checks Search Console with `audithelm_striking_distance` `{"minImpressions":0,"minPos":0,"maxPos":100}`. It checks for `audithelm_keyword_ideas`/`audithelm_keyword_metrics`, states the monthly keyword spend cap, and warns if the workspace has no `.git`.
   - **Human step (Search Console):** if the check returns no rows, `/growth-init` stops. Connect Search Console for this client in the AuditHelm UI, then run `/growth-init` again.
2. **Step 0b — Business profile (`.palsync/growth-profile.json`):** Asks one grouped question for `businessType` (`b2b-saas`, `local-service`, `ecommerce`, `professional-services`, `publisher`, `other`), `salesMotion`, `primaryConversion`, `market` (`level` + `value`), and optional `dealSize`, writes `.palsync/growth-profile.json`, and tells you to commit it.
   - **Playbook mapping:** `b2b-saas`, `local-service`, `ecommerce`, `professional-services`, and `publisher` load their evidence-backed sections in `.agents/growth-templates/PLAYBOOKS.md`. `other` loads `generic` (no type-specific evidence yet; the skill tells the owner).
3. **Step 1 — Product-marketing context (`product-marketing`):** Writes `.agents/product-marketing.md` with ICP, offers, pricing, verified proof points, Voice-of-Customer (VoC) objections, and the competitor list (plus services and service areas for `local-service`, or products, ICP, and market otherwise).
   - **Human checkpoint 1:** you confirm pricing, proof, and market or service areas.
4. **Step 2 — Brand & design context (`/impeccable init` or `/impeccable document`):** Writes `PRODUCT.md` and `DESIGN.md` with brand tone, visual tokens, and component patterns only (no pricing, offers, or rival claims).
5. **Step 3 — Dated competitor dossiers (`competitor-profiling` + `web-research-mcp`):** Writes `.agents/competitors/<slug>.md` with sourced facts, dated `<90` days old, for each key competitor.
6. **Step 4 — SEO direction & keyword research (`seo-direction`):** Reads only the matching `PLAYBOOKS.md` section, pulls AuditHelm telemetry into `.palsync/growth-data/`, runs [keyword research](#keyword-research), scores 4-part Business Relevance (`<60/100` -> `Do-Not-Chase`), validates winnable SERPs and AI visibility via `web-research-mcp`, maps 80/20 tiers, and writes `STRATEGY.md`. It also fills the `.palsync/seo-context.md` stub (if it holds placeholders) for the `palsync` `seo-*` skills.
   - **Human checkpoint 2:** you confirm the tiers, the top keyword clusters, and `Do-Not-Chase`.
7. **Step 5 — First Stage 1 proposals (`growth-propose`, scope `site-wide`):** Writes atomic, scored, forecast-backed `- **Status:** DRAFT` files in `proposals/NNN-<slug>.md`.
8. **Step 6 — Hand back:** Shows the score-sorted proposal index first, then the open `Owner decision needed:` questions. `/growth-init` never runs `growth-execute`. Review each proposal, set approved ones to `- **Status:** APPROVED`, and run `growth-execute` on one approved on-site proposal at a time.

---

## Keyword Research

`seo-direction` finds keywords with real demand in the target market; it does not only qualify existing GSC queries. Never invent a keyword, a volume, or a KD.

1. **Seeds:** GSC queries (wide bounds), `.agents/product-marketing.md` (products, use cases, integrations, and competitors; or services × service areas for `local-service`), competitor dossier pages, and owner-named terms.
2. **Expand with `audithelm_keyword_ideas`:** `seeds` mode (max 20 seeds per call), `site` mode (the client domain), and `competitor_ranked` + `gap` modes (keywords a competitor ranks for and the client does not) for the top 3 competitors (sales calls/lost deals first for `b2b-saas` and `professional-services`, then `competitors_domain`, then SERP overlap).
3. **Supplement:** Google autocomplete and People Also Ask questions for the target `market` via `web-research-mcp`.
4. **Short list:** cluster candidates by intent, keeping clusters with volume or high-relevance/BOFU clusters with `no data`.
5. **Score with `audithelm_keyword_metrics`:** KD for the short list (max 200 keywords), and volume where missing. Rank clusters by Business Relevance, buying stage (`BOFU` > `MOFU` > `TOFU`), `PLAYBOOKS.md` priority (valuing BOFU terms by buying intent and deal size rather than raw volume alone), then volume/KD.
6. **Write `STRATEGY.md -> Keyword Universe`:** clusters with stage, volume, KD, source, 4-part Business Relevance, and target URL (`target`, `mapped`, `do-not-chase`, or `unvalidated`).

**Limits (from `specs/AUDITHELM_CONTRACT.md`):**

- A `null` volume means no data or low data, never 0. It is written as `no data`.
- Location comes from `.palsync/growth-profile.json` `market`: `local-service` uses `state` or `city` level; other types use `country` (or main country for `global`). KD and `competitor_ranked`/`gap` modes are country-level only.
- AuditHelm caches results for 30 days; a cache hit costs $0.
- Both tools share a per-client monthly spend cap (`keywordMetricsMonthlyCapUsd`, default $2) and a workspace DataForSEO cap. At `spend_cap_client` or `spend_cap_workspace`, paid calls stop and the remaining keywords are `unvalidated`.
- Call limits per run: at most 12 `audithelm_keyword_ideas` calls on a first run and 4 on a sprint refresh, unless the owner approves more. The skill shows the expected cost before the calls.

**Keyword store (`.palsync/growth-keywords.json`):** `seo-direction` saves every paid result in this file before it uses it. A rerun skips an `audithelm_keyword_ideas` call (same mode, input, and location) or an `audithelm_keyword_metrics` row that is younger than 90 days, so no result is bought twice. **Commit this file**; it is companion state, not cache.

---

## Proposals, Blueprints & Lifecycle

- **One problem, one decision:** each `proposals/NNN-<slug>.md` file holds one root cause and one change you can approve or reject on its own. One proposal can touch many pages when one root cause (for example, one template) causes the problem on all of them. Different root causes, lanes, verification methods, or blocking owner questions go in separate proposals.
- **Proposal types (`Type:`):** `template-update`, `tier1-page-optimize`, `tier2-page-refresh`, `new-page`, `tech-seo`, `cro-update` (one conversion change: CTA, form, proof, pricing visibility, or self-reported attribution), and `off-site` (owner actions outside the site: review profiles, GBP, listicles, digital PR, links — `growth-execute` never runs it).
- **AuditHelm findings (`site-wide` and `audithelm` scope):** `growth-propose` reads `audithelm_triage` (default bounds) and `audithelm_requirements`, saves the raw JSON to `.palsync/growth-data/<YYYY-MM-DD>/`, and writes a proposal only for a current, non-`information`, not-`Do-Not-Chase` finding with no duplicate `- **AuditHelm Finding:** <findingId>`. It maps each category to a `Type` (one proposal per template when `palsync impact context` shows several), starts Impact at `5`/`4`/`3` for `critical_blocker`/`high_impact`/`opportunity`, and sets Confidence `5` because a check result is measured data. `gsc-*` and `search-traffic-drop` findings become no proposal: it lists them as `investigate in seo-direction`. It never calls `audithelm_update_finding`.
- **`new-page` blueprints (`BLUEPRINTS.md`):** `landing-service`, `comparison`, `guide-aeo`, `alternatives`, `integration`, `use-case`, and `pricing` (with the 5-step Mechanical Wiring Checklist; `comparison` and `alternatives` require a `<90`-day competitor dossier).
- **Scores & forecasts:** every proposal records `Score = Impact × Confidence ÷ Effort`, `Success Metric` (from `PLAYBOOKS.md`), `Forecast`, `Baseline`, `Measure After` (default `28 days` after publish, an owner-adjustable assumption), and blank `Published:`.
- **`Depends on:`, `REJECTED` & re-proposal:** `growth-propose` checks open proposals (`DRAFT`, `APPROVED`, `SHIPPED_TEST`, `PUBLISHED`, `OWNER_DONE`) for overlaps and links dependencies instead of duplicating. It does not treat `REJECTED` as open; a re-proposal of the same target and defect needs new evidence and a `Supersedes:` link. `growth-execute` stops unless every dependency is `SHIPPED_TEST`, `PUBLISHED`, `MEASURED`, or `OWNER_DONE`, and names the blocking proposal. It shows the score-sorted proposal index first, then asks any open `Owner decision needed:` questions.
- **Backup, baseline & retries:** `growth-execute` copies every existing `Scoped Files` entry to `.palsync/growth-runs/NNN-before/`, records the git HEAD sha (or `no git`) and the new files, and saves Lighthouse scores to `NNN-lighthouse-before.json` before Pass A. Any category score more than **5 points** below baseline fails gate 5 (5 = owner-adjustable assumption). Each gate allows **3** fix-and-recheck attempts; on the 3rd failure it restores the backup, deletes new files, undoes `new-page` wiring, re-pushes with `pal_push`, keeps `APPROVED`, and writes `Result: FAILED at gate N`. A `Reverts:` proposal restores the backup in place of the content lanes and still runs every gate.
- **Learning loop:** `growth-measure` appends one `Calibration` row per measured `Type` to `STRATEGY.md -> Decision Log` (`Date | Calibration | <Type>: X/Y forecasts accurate | -`). The next `growth-propose` run reads the row plus `## Tested Learnings`: a `Type` with `Y >= 3` and `X/Y < 50%` lowers `Confidence` by 1 (minimum 1, `Calibration: <Type> X/Y, Confidence -1`), and a measured `loss` for the same change and page type is not re-proposed without new evidence (`Learning applied:` cites the learning).
- **Profile change:** `STRATEGY.md` records `Profile confirmedAt` from `.palsync/growth-profile.json`. When the profile `confirmedAt` is newer than the stamp (or the stamp is missing), `seo-direction` re-scores Business Relevance for all clusters, including `do-not-chase` rows (free; no paid calls for them), moves rows across the 60/100 line in both directions, uses the new `PLAYBOOKS.md` section if `businessType` changed, and logs each move. `growth-propose` and `growth-execute` stop and send the owner to `seo-direction` until the stamp matches.
- **Due reminder:** `growth-propose`, `seo-direction`, and `growth-init` Step 6 end with a read-only list: `N proposals due for measurement: <ids>. Run /growth-measure.` A proposal is due when it is `PUBLISHED` or `OWNER_DONE` and today is on or after `Published:` + `Measure After`, or when its `Next Check:` is on or before today. It never measures.
- **Status lifecycle:**
  - On-site: `DRAFT` -> `APPROVED` -> `SHIPPED_TEST` -> `PUBLISHED` (owner provides publish date) -> `MEASURED`
  - `off-site`: `DRAFT` -> `APPROVED` -> `OWNER_DONE` -> `MEASURED`
  - `DRAFT` or `APPROVED` -> `REJECTED` (terminal; the owner sets `- **Rejected Reason:**`).
  - Write only the value on the header line (for example `- **Status:** APPROVED`).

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
  APPROVED --> OWNER_DONE: owner does Owner steps (off-site)
  OWNER_DONE --> OWNER_DONE: inconclusive, Next Check +28 days
  OWNER_DONE --> MEASURED: growth-measure verdict
  MEASURED --> [*]: loss also writes a DRAFT revert proposal
  REJECTED --> [*]
```

```mermaid
%% AuditHelm Findings to Proposals
flowchart TD
  A["audithelm_triage<br/>clientId, default bounds"] --> R["audithelm_requirements<br/>reqIds of kept findings"]
  A --> F["Filter<br/>information, no current result, Do-Not-Chase"]
  R --> F
  F -->|"gsc-* / search-traffic-drop"| I["List: investigate in seo-direction"]
  F --> D{"Dedupe by<br/>AuditHelm Finding: findingId"}
  D -->|"match, not REJECTED"| X["Skip: name that proposal"]
  D -->|"REJECTED, no new evidence"| X
  D -->|"REJECTED, priority rose or new URLs"| S["Supersedes: rejected id"]
  D -->|"no match, human"| H["One proposal with<br/>Owner decision needed:"]
  D -->|"no match"| T["Map category to Type<br/>tech-seo / template-update / off-site"]
  S --> T
  T --> P{"palsync impact context:<br/>more than one template?"}
  P -->|"one"| O["One scored DRAFT per finding"]
  P -->|"many"| M["One per template<br/>same findingId (part N/M)"]
  O --> Z["Scored DRAFT<br/>Impact from priority, Confidence 5"]
  M --> Z
```

---

## Data, Analytics & Measurement

- **Analytics rule:** Never add analytics or tracking tags or tools, do not use third-party analytics data (for example GA4), and never install or reference `ab-testing` or `conversion-tracking`.
- **First-party analytics:** The owner is building a **first-party analytics** source; `growth-measure` will read conversions from it once its contract is recorded and the owner has configured it. Until then, measurement uses AuditHelm GSC, AuditHelm AI visibility data, and self-reported attribution answers (`"How did you hear about us?"`) the owner supplies, and explicitly states the gap.
- **Production check:** Before the measurement clock starts (and for `PUBLISHED` proposals with no check yet), `growth-measure` fetches each live production URL read-only with a web tool or `curl -sL` and compares the title, meta description, canonical, and `H1` with `.palsync/growth-runs/NNN-protected.json`. It records `Production Check: match | mismatch (<fields>) | not checked (<exact error>)`; a mismatch keeps `SHIPPED_TEST`, names the differing fields, and does not start the clock.
- **AuditHelm GSC caps & measurement impact:** AuditHelm stores at most **25 top queries**, **25 top pages**, and **100 query/page pairs** per 28-day period (ending 3 days before sync) — it is not a full list. When a target URL or query is outside those caps, `growth-measure` records `no data: outside AuditHelm caps` and marks the verdict `inconclusive` (scheduling a `+28 days` re-check when a data gap may close) rather than guessing. GSC comparisons never span the late-2025 `&num=100` change.
- **AI visibility snapshot:** For an AI visibility success metric, the `audithelm_dataforseo` snapshot date must be on or after `Published:`. If it is not, `growth-measure` records `no data: AI snapshot <date> predates publish`, assigns `inconclusive`, and sets `Next Check:` to the next monthly snapshot (snapshot date + ~30 days, an assumption).

---

## Recurring Sprint Loop (5 Steps)

Repeat this loop for ongoing growth sprints:

1. **Refresh telemetry, keywords & stale context (`seo-direction`):** Refresh any competitor dossier older than 90 days (`.agents/competitors/<slug>.md`) and re-run `seo-direction` against latest AuditHelm telemetry (saved in `.palsync/growth-data/`), AI visibility data, and `web-research-mcp` SERP checks to update `STRATEGY.md`. It starts from `.palsync/growth-keywords.json` and makes paid `audithelm_keyword_ideas`/`audithelm_keyword_metrics` calls only for new seeds, competitors, or owner terms and for results older than 90 days. When the profile `confirmedAt` is newer than the `Profile confirmedAt` stamp (or the stamp is missing), it re-scores all clusters, including `do-not-chase` rows, free of paid calls, and logs each move. Commit the updated keyword store.
2. **Discover & propose (`growth-propose`):** Run scoped read-only audits (`site-wide`, `template:<name>`, `url:<path>`, `new-pages`, or `audithelm` for findings only) guided by `PLAYBOOKS.md` and filtered by `STRATEGY.md -> Do-Not-Chase` to generate scored, forecast-backed `- **Status:** DRAFT` proposals in `proposals/NNN-<slug>.md`. It applies the latest `Calibration` row and `## Tested Learnings`, and ends with the read-only due reminder.
3. **Human triage & approval:** Review `DRAFT` proposals, answer any `Owner decision needed:` questions, add guidance under `## Approval Notes`, and set selected proposals to `- **Status:** APPROVED` (for `off-site` proposals, perform the `Owner steps:` outside the site, then set `- **Status:** OWNER_DONE` and `- **Published:**` to the finish date).
4. **Execute & verify on test instance (`growth-execute`):** Execute each `APPROVED` on-site proposal only when every `Depends on:` proposal is `SHIPPED_TEST`, `PUBLISHED`, `MEASURED`, or `OWNER_DONE`. Back up `Scoped Files` to `.palsync/growth-runs/NNN-before/`, record the Lighthouse baseline, then run strict `SEO -> Copy -> Design` lanes (protecting Pass A/B outputs in `.palsync/growth-runs/`), push to the **test instance** via `pal_push`, and pass every deterministic gate (`seoLocal`, `preview` + `impeccable detect`, `seo-verify`, `lighthouse` with the 5-point regression check, `1440px`/`768px`/`390px` `screenshot`, `regression`/`completionGate`) to reach `- **Status:** SHIPPED_TEST`. Each gate allows 3 attempts; the 3rd failure restores the backup and keeps `APPROVED`.
5. **Publish & measure (`growth-measure`):** Publish verified test changes to production in PalBuilder. Run `growth-measure`: it asks for publish dates, checks the live production title, meta description, canonical, and `H1` against `NNN-protected.json` before the clock starts, then after `Measure After` (default **28 days**) checks live telemetry and confounders, compares results against `Forecast`, sets `- **Status:** MEASURED` with verdict `win` / `neutral` / `loss` / `inconclusive`, logs to `STRATEGY.md -> Decision Log`, and writes `.agents/product-marketing.md -> ## Tested Learnings` **only** from confirmed wins or losses. It appends one `Calibration` row per measured `Type` to the `Decision Log` for the next `growth-propose` run. An AI visibility snapshot older than `Published:` gives `inconclusive` with `Next Check:` at the next snapshot. On a `loss`, it also writes a DRAFT revert proposal (`Reverts:`).

### `growth-execute` Flow

Every hard stop happens before any file changes. Each failed gate sends the work back to the lane that owns the fix.

```mermaid
flowchart TD
  A(["growth-execute on one proposal"]) --> G1{"Status is APPROVED?"}
  G1 -->|"no, including REJECTED"| X1["STOP, no edits"]
  G1 -->|"yes"| G2{"Type is off-site?"}
  G2 -->|"yes"| X2["STOP: owner does it,<br/>then sets OWNER_DONE"]
  G2 -->|"no"| G3{"growth-profile.json exists and<br/>STRATEGY Profile confirmedAt matches?"}
  G3 -->|"no profile"| X3["STOP: run growth-init"]
  G3 -->|"stale stamp"| X3S["STOP: run seo-direction first"]
  G3 -->|"yes"| G4{"Cluster in Do-Not-Chase, or<br/>comparison dossier 90+ days old?"}
  G4 -->|"yes"| X4["STOP: fix strategy or refresh dossier"]
  G4 -->|"no"| G5{"Every Depends on proposal is<br/>SHIPPED_TEST, PUBLISHED, MEASURED,<br/>or OWNER_DONE?"}
  G5 -->|"no"| X5["STOP, no edits: name the blocking<br/>proposal and status; REJECTED<br/>means remove it or re-propose"]
  G5 -->|"yes"| BK["Back up Scoped Files to NNN-before/;<br/>record git HEAD sha or no git,<br/>and the new files"]
  BK --> LB["Lighthouse baseline<br/>NNN-lighthouse-before.json"]
  LB --> RV{"Reverts set?"}
  RV -->|"yes"| RR["Restore NNN-before/ in place<br/>of the Pass A/B/C content work"]
  RV -->|"no"| NP{"Type is new-page?"}
  NP -->|"yes"| W["Blueprint + 5-step wiring<br/>page, route, pal.json, sitemap, links"]
  NP -->|"no"| PA
  W --> PA["Pass A: SEO / GEO<br/>seo-fix, seo-autofix (skip if N/A)"]
  RR --> L1
  PA --> PB["Pass B: Copy / CRO<br/>copywriting, copy-editing"]
  PB --> SN["Save Pass A + B protected values<br/>.palsync/growth-runs/NNN-protected.json"]
  SN --> PC["Pass C: Design with impeccable<br/>or skipped with reason"]
  PC --> L1["1. seoLocal + AST checks"]
  L1 --> L2["2. pal_push to test instance"]
  L2 --> L3{"3. preview: protected values same<br/>and impeccable detect not exit 2?"}
  L3 -->|"fail, attempts below 3"| PC
  L3 -->|"fail, 3rd attempt"| XR["Restore NNN-before/, delete new files,<br/>undo new-page wiring, re-push pal_push,<br/>keep APPROVED, Result: FAILED at gate N"]
  L3 -->|"pass"| L4{"4. seo-verify"}
  L4 -->|"fail, attempts below 3"| PA
  L4 -->|"fail, 3rd attempt"| XR
  L4 -->|"pass"| L5{"5. every lighthouse category<br/>at most 5 points below baseline?"}
  L5 -->|"SEO fail, attempts below 3"| PA
  L5 -->|"design fail, attempts below 3"| PC
  L5 -->|"fail, 3rd attempt"| XR
  L5 -->|"pass"| L6["6. screenshot 1440, 768, 390 px<br/>STATE: VERIFIED"]
  L6 -->|"fail, attempts below 3"| PC
  L6 -->|"fail, 3rd attempt"| XR
  L6 -->|"pass"| L7["7. regression + completionGate"]
  L7 -->|"fail, 3rd attempt"| XR
  L7 -->|"pass"| R(["Receipt: Backup, Lighthouse Baseline,<br/>Result PASS, GSC baseline<br/>Status SHIPPED_TEST, Decision Log row"])
```

### `growth-measure` Flow

`growth-measure` makes no paid calls and never edits site code.

```mermaid
flowchart TD
  A(["growth-measure"]) --> S["Select SHIPPED_TEST, PUBLISHED,<br/>and OWNER_DONE proposals<br/>(ignore REJECTED)"]
  S --> PC{"Production check: title, meta,<br/>canonical, H1 against<br/>NNN-protected.json"}
  PC -->|"mismatch"| PM["Keep SHIPPED_TEST, no clock,<br/>name the differing fields"]
  PC -->|"match, not checked, or off-site"| Q["One grouped question for missing<br/>publish or finish dates"]
  Q --> D{"today is on or after<br/>Published + Measure After?"}
  D -->|"no"| N["List as not due"]
  D -->|"yes"| T["Collect telemetry: GSC, AI visibility,<br/>conversions (no data for now)"]
  T --> AIC{"AI visibility metric?<br/>snapshot date on or after Published?"}
  AIC -->|"older snapshot"| ND["no data: AI snapshot predates publish;<br/>inconclusive; Next Check next snapshot"]
  AIC -->|"yes or not an AI metric"| C["Check confounders: core updates,<br/>other edits, seasonality, num=100 change"]
  C --> V{"Verdict"}
  V -->|"win"| W["MEASURED + Decision Log<br/>+ Tested Learnings"]
  V -->|"loss"| LS["MEASURED + Decision Log + Tested Learnings<br/>+ DRAFT revert proposal with Reverts"]
  V -->|"neutral"| NE["MEASURED + Decision Log"]
  V -->|"inconclusive, data gap may close"| IR["Keep status, Next Check +28 days"]
  V -->|"inconclusive, other cause"| IM["MEASURED + Decision Log"]
  W & LS & NE & IR & IM --> R(["Reply: results table, not-due list,<br/>Calibration rows per Type"])
  N --> R
  PM --> R
  ND --> R
```

---

## Companion & Workspace Files

Never store companion files under `.palsync/cache/` (`palsync` ignores and may delete that folder):

| Path | Purpose | Git handling |
| --- | --- | --- |
| `.palsync/growth-profile.json` | Confirmed business profile (`businessType`, `salesMotion`, `primaryConversion`, `market`). | **Commit** |
| `.palsync/growth-keywords.json` | Saved paid `audithelm_keyword_ideas` and `audithelm_keyword_metrics` results (prevents re-buying for 90 days). | **Commit** |
| `.palsync/growth-init.md` | `growth-init` onboarding progress state. | Commit or keep in workspace |
| `.palsync/seo-context.md` | Site context read by `palsync` `seo-*` skills (populated by `growth-init` if placeholders). | Commit |
| `.palsync/growth-data/` | Raw AuditHelm JSON responses saved per date (`YYYY-MM-DD/<tool>.json`) to keep bulk payloads out of context. | **Can be git-ignored** |
| `.palsync/growth-runs/` | No-clobber snapshots of protected Pass A/B values (`NNN-protected.json`), pre-change backups (`NNN-before/`), and Lighthouse baselines (`NNN-lighthouse-before.json`) saved by `growth-execute`. | Commit or git-ignore |
| `proposals/.work/` | Per-URL Stage 1 scratch notes created during `growth-propose`. | **Can be git-ignored** |
