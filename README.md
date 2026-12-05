# pal-growth

Standalone, zero-touch SEO, CRO, competitor research, and web design workflow overlay for [`contractpal/palsync`](https://github.com/contractpal/palsync) (`v0.30.0` baseline).

`pal-growth` installs cleanly into any existing `palsync` (CloudPiston PalBuilder) workspace without modifying or forking `palsync`.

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
3. **4 custom `pal-growth` skills** (copied into `.agents/skills/<name>` with `.claude/skills/<name>` symlinks to `../../.agents/skills/<name>`):
   - `growth-init` — first-run onboarding in one command (`/growth-init`). Loads each sub-skill in order, resumes where a past run stopped, and stops at the first proposal index. Never runs `growth-execute`.
   - `seo-direction` — AuditHelm + `web-research-mcp` strategy, keyword discovery and validation (`audithelm_keyword_ideas` + `audithelm_keyword_metrics`), 80/20 tiers, `Do-Not-Chase` filtering, and `STRATEGY.md` authoring.
   - `growth-propose` — Stage 1 read-only discovery generating atomic proposals (one problem, one decision; `- **Status:** DRAFT`) in `proposals/NNN-<slug>.md`.
   - `growth-execute` — Stage 2 runner for proposals whose `**Status:**` value is `APPROVED` using sequential `SEO -> Copy -> Design` lanes, `pal_push` to the test instance, and deterministic verification gates.
4. **4 workspace templates** copied into `.agents/growth-templates/`:
   - `CLAUDE.growth.md`
   - `STRATEGY.template.md`
   - `PROPOSAL.template.md`
   - `BLUEPRINTS.md` (`landing-service`, `comparison`, `guide-aeo` blueprints + 5-step Mechanical Wiring Checklist)
5. **`CLAUDE.md` managed block**:
   - Idempotently injects or updates the `<!-- pal-growth:start -->` ... `<!-- pal-growth:end -->` rules block without disturbing existing repository instructions.
6. **`proposals/` directory**:
   - Created if missing to hold atomic CRM Project Tracker proposals (`proposals/NNN-<slug>.md`).

---

## Installation & Updates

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

**After install, restart the agent session** so that `/` lists the new skills (`/growth-init`, `/seo-direction`, `/growth-propose`, `/growth-execute`, and the marketing skills). `/impeccable` is one menu entry: `init`, `document`, `critique`, `polish`, `layout`, ... are arguments to it (for example `/impeccable init`), not separate skills.

> **Updates:** Re-running `bin/install.sh` is the **only supported update path** for `pal-growth` and its upstream skills. Do not run standalone `impeccable update` or `skills update` directly, as `bin/install.sh` re-applies `impeccable` pruning, keeps only the 6 allowed `marketingskills`, refreshes the 4 custom skills and `.agents/growth-templates/`, and updates the `CLAUDE.md` managed block idempotently.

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

## First-Run Onboarding Order (7 Steps)

**Run `/growth-init`** once in a new `palsync` workspace after `bin/install.sh` finishes and the agent session restarts. It loads each sub-skill (it never does a step from memory), records progress in `.palsync/growth-init.md`, and on a rerun skips each step whose artifact is complete. A rerun never pays for keywords again.

What `/growth-init` does, in order:

1. **Preflight (Step 0):** Confirms the `pal_*` and `audithelm_*` MCP tools (runs `audithelm-init` if AuditHelm is not linked), gets the client id, and checks Search Console with `audithelm_striking_distance` `{"minImpressions":0,"minPos":0,"maxPos":100}`. It checks for `audithelm_keyword_ideas`/`audithelm_keyword_metrics`, states the monthly keyword spend cap, and warns if the workspace has no `.git`.
   - **Human step (Search Console):** if the check returns no rows, `/growth-init` stops. Connect Search Console for this client in the AuditHelm UI, then run `/growth-init` again.
2. **Product-marketing context (`product-marketing`):** Writes `.agents/product-marketing.md` with ICP, offers, pricing, verified proof points, Voice-of-Customer (VoC) objections, the competitor list, services, and service areas (city and state).
   - **Human checkpoint 1:** you confirm pricing, proof, and service areas.
3. **Brand & design context (`/impeccable init` or `/impeccable document`):** Writes `PRODUCT.md` and `DESIGN.md` with brand tone, visual tokens, and component patterns only (no pricing, offers, or rival claims).
4. **Dated competitor dossiers (`competitor-profiling` + `web-research-mcp`):** Writes `.agents/competitors/<slug>.md` with sourced facts, dated `<90` days old, for each key competitor.
5. **SEO direction & keyword research (`seo-direction`):** Pulls AuditHelm telemetry (GSC `audithelm_striking_distance` with wide bounds, `audithelm_crawl_pages`, `audithelm_dataforseo` snapshots), runs [keyword research](#keyword-research), qualifies queries (`<60/100` business relevance -> `Do-Not-Chase`), validates winnable SERPs via `web-research-mcp`, maps 80/20 tiers, and writes `STRATEGY.md`. It also fills the `.palsync/seo-context.md` stub (if it holds placeholders) for the `palsync` `seo-*` skills.
   - **Human checkpoint 2:** you confirm the tiers, the top keyword clusters, and `Do-Not-Chase`.
6. **First Stage 1 proposals (`growth-propose`, scope `site-wide`):** Writes atomic `- **Status:** DRAFT` files in `proposals/NNN-<slug>.md` and shows the priority-sorted proposal index first, then the open `Owner decision needed:` questions.
7. **Hand back — you execute approved work (`growth-execute`):** `/growth-init` stops at the proposal index and never runs `growth-execute`. Review each proposal, set the approved ones to `- **Status:** APPROVED`, then run `growth-execute` on one approved proposal at a time. It runs **Pass A (SEO/GEO) -> Pass B (Copy/CRO) -> Pass C (Design)**, pushes via `pal_push` to the PalBuilder **test instance**, passes all deterministic gates (`seoLocal`, `preview` + `impeccable detect`, `seo-verify`, `lighthouse`, `1440px`/`768px`/`390px` `screenshot`, `regression`/`completionGate`), and records `- **Status:** SHIPPED_TEST`.

---

## Keyword Research

`seo-direction` finds keywords with real volume; it does not only qualify existing GSC queries. Never invent a keyword, a volume, or a KD.

1. **Seeds:** services × service areas from `.agents/product-marketing.md`, GSC queries (wide bounds), competitor dossier pages, and owner-named terms.
2. **Expand with `audithelm_keyword_ideas`:** `seeds` mode (max 20 seeds per call), `site` mode (the client domain), and `competitor_ranked` + `gap` modes (keywords a competitor ranks for and the client does not) for the top 3 competitors.
3. **Supplement:** Google autocomplete and People Also Ask questions for the service area, via `web-research-mcp`.
4. **Short list:** cluster the candidates, then keep the clusters with volume, or with high relevance and no data.
5. **Score with `audithelm_keyword_metrics`:** KD for the short list (max 200 keywords), and volume where it is missing.
6. **Write `STRATEGY.md -> Keyword Universe`:** clusters with volume, KD, source, Business Relevance, and target URL (`target`, `mapped`, `do-not-chase`, or `unvalidated`).

**Limits (from `specs/AUDITHELM_CONTRACT.md`):**

- A `null` volume means no data or low data, never 0. It is written as `no data`.
- Volume uses the state/city location of the service area. KD is country-level only, and the `competitor_ranked`/`gap` modes are country-level only.
- AuditHelm caches results for 30 days; a cache hit costs $0.
- Both tools share a per-client monthly spend cap (`keywordMetricsMonthlyCapUsd`, default $2) and a workspace DataForSEO cap. At `spend_cap_client` or `spend_cap_workspace`, paid calls stop and the remaining keywords are `unvalidated`.
- Call limits per run: at most 12 `audithelm_keyword_ideas` calls on a first run and 4 on a sprint refresh, unless the owner approves more. The skill shows the expected cost before the calls.

**Keyword store (`.palsync/growth-keywords.json`):** `seo-direction` saves every paid result in this file before it uses it. A rerun skips an `audithelm_keyword_ideas` call (same mode, input, and location) or an `audithelm_keyword_metrics` row that is younger than 90 days, so no result is bought twice. **Commit this file**; it is companion state, not cache.

---

## Proposals

- **One problem, one decision:** each `proposals/NNN-<slug>.md` file holds one root cause and one change you can approve or reject on its own. One proposal can touch many pages when one root cause (for example, one template) causes the problem on all of them. Different root causes, lanes, verification methods, or blocking owner questions go in separate proposals.
- **`Depends on:`** `none` or the proposal ids that must ship first. `growth-propose` checks open proposals for the same defect and links them instead of a duplicate.
- **`Owner decision needed:`** `none` or the question you must answer before approval (for example, which email is correct). The agent shows the proposals first and asks the questions after the index.
- **Status values:** `DRAFT` -> `APPROVED` -> `SHIPPED_TEST`. Type the value only: `- **Status:** APPROVED`. `growth-propose` writes `DRAFT`, you set `APPROVED`, and `growth-execute` sets `SHIPPED_TEST`.

---

## Recurring Sprint Loop (5 Steps)

Repeat this loop for ongoing growth sprints:

1. **Refresh telemetry, keywords & stale context (`seo-direction`):** Refresh any competitor dossier older than 90 days (`.agents/competitors/<slug>.md`) and re-run `seo-direction` against latest AuditHelm GSC/crawl/AI visibility data and `web-research-mcp` SERP checks to update `STRATEGY.md`. It starts from `.palsync/growth-keywords.json` and makes paid `audithelm_keyword_ideas`/`audithelm_keyword_metrics` calls only for new seeds, competitors, or owner terms and for results older than 90 days. Commit the updated keyword store.
2. **Discover & propose (`growth-propose`):** Run scoped read-only audits (`template:<name>`, `url:<path>`, `new-pages`, or `site-wide`) filtered by `STRATEGY.md -> Do-Not-Chase` to generate new atomic `- **Status:** DRAFT` proposals in `proposals/NNN-<slug>.md`.
3. **Human triage & approval:** Review `DRAFT` proposals alongside your CRM Project Tracker, add any guidance under `## Approval Notes`, answer each `Owner decision needed:` question, and set selected proposals to `- **Status:** APPROVED` (type the value only).
4. **Execute & verify on test instance (`growth-execute`):** Execute each `APPROVED` proposal in strict `SEO -> Copy -> Design` lanes (obeying the No-Clobber rule), push to the test instance via `pal_push`, and pass every deterministic verification gate to reach `- **Status:** SHIPPED_TEST`.
5. **Publish & log learnings:** Review the test instance and `## Verification Receipt`, publish approved test changes to production in PalBuilder, and confirm `STRATEGY.md -> Decision Log` (and `.agents/product-marketing.md -> ## Tested Learnings` when messaging changed) reflects the shipped outcome.
