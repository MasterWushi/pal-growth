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
3. **3 custom `pal-growth` skills** (copied into `.agents/skills/<name>` with `.claude/skills/<name>` symlinks to `../../.agents/skills/<name>`):
   - `seo-direction` — AuditHelm + `web-research-mcp` strategy, 80/20 tiers, `Do-Not-Chase` filtering, and `STRATEGY.md` authoring.
   - `growth-propose` — Stage 1 read-only discovery generating atomic proposals (`- **Status:** DRAFT`) in `proposals/NNN-<slug>.md`.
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

Run `bin/install.sh` from the root of your target `palsync` repository:

```bash
cd /path/to/your-palsync-site
/path/to/pal-growth/bin/install.sh
```

> **Updates:** Re-running `bin/install.sh` is the **only supported update path** for `pal-growth` and its upstream skills. Do not run standalone `impeccable update` or `skills update` directly, as `bin/install.sh` re-applies `impeccable` pruning, keeps only the 6 allowed `marketingskills`, refreshes `.agents/growth-templates/`, and updates the `CLAUDE.md` managed block idempotently.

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

Run these steps once in a new `palsync` workspace after `bin/install.sh` finishes:

1. **Verify `palsync` & AuditHelm connectivity:** Run `audithelm-init` (if not already configured) and confirm `pal_*` and `audithelm_*` MCP tools are available.
2. **Establish brand & design context (`/impeccable init` or `/impeccable document`):** Create `PRODUCT.md` and `DESIGN.md` with brand tone, visual tokens, and component patterns only (no pricing, offers, or rival claims).
3. **Create product-marketing context (`product-marketing`):** Populate `.agents/product-marketing.md` with ICP, offers, pricing, verified proof points, Voice-of-Customer (VoC) objections, and competitor list.
4. **Build dated competitor dossiers (`competitor-profiling` + `web-research-mcp`):** Create `.agents/competitors/<slug>.md` with sourced facts dated `<90` days old before drafting any comparison pages.
5. **Set SEO & growth direction (`seo-direction`):** Pull AuditHelm telemetry (GSC `audithelm_striking_distance`, `audithelm_crawl_pages`, AI visibility/`audithelm_dataforseo` snapshots), find keyword ideas with `audithelm_keyword_ideas` and volume/KD with `audithelm_keyword_metrics` (`null` volume = no data), qualify queries (`<60/100` business relevance -> `Do-Not-Chase`), validate winnable SERPs via `web-research-mcp`, map 80/20 tiers, and write `STRATEGY.md`.
6. **Generate Stage 1 proposals (`growth-propose`):** Run read-only diagnostics (`site-wide`, `template:<name>`, `url:<path>`, or `new-pages`) to produce atomic `- **Status:** DRAFT` files in `proposals/NNN-<slug>.md`. Review them (and optionally copy into your CRM Project Tracker), then flip approved files to `APPROVED`: type `APPROVED` as the `**Status:**` value.
7. **Execute approved work (`growth-execute`):** Run one `APPROVED` proposal at a time through sequential **Pass A (SEO/GEO) -> Pass B (Copy/CRO) -> Pass C (Design)** lanes, push via `pal_push` to the PalBuilder **test instance**, pass all deterministic gates (`seoLocal`, `preview` + `impeccable detect`, `seo-verify`, `lighthouse`, `1440px`/`768px`/`390px` `screenshot`, `regression`/`completionGate`), and record `- **Status:** SHIPPED_TEST`.

---

## Recurring Sprint Loop (5 Steps)

Repeat this loop for ongoing growth sprints:

1. **Refresh telemetry & stale context (`seo-direction`):** Refresh any competitor dossier older than 90 days (`.agents/competitors/<slug>.md`) and re-run `seo-direction` against latest AuditHelm GSC/crawl/AI visibility data, `audithelm_keyword_metrics` volume/KD (refresh after the 30-day cache), and `web-research-mcp` SERP checks to update `STRATEGY.md`.
2. **Discover & propose (`growth-propose`):** Run scoped read-only audits (`template:<name>`, `url:<path>`, `new-pages`, or `site-wide`) filtered by `STRATEGY.md -> Do-Not-Chase` to generate new atomic `- **Status:** DRAFT` proposals in `proposals/NNN-<slug>.md`.
3. **Human triage & approval:** Review `DRAFT` proposals alongside your CRM Project Tracker, add any guidance under `## Approval Notes`, and mark selected proposals `APPROVED` (type `APPROVED` as the `**Status:**` value).
4. **Execute & verify on test instance (`growth-execute`):** Execute each `APPROVED` proposal in strict `SEO -> Copy -> Design` lanes (obeying the No-Clobber rule), push to the test instance via `pal_push`, and pass every deterministic verification gate to reach `- **Status:** SHIPPED_TEST`.
5. **Publish & log learnings:** Review the test instance and `## Verification Receipt`, publish approved test changes to production in PalBuilder, and confirm `STRATEGY.md -> Decision Log` (and `.agents/product-marketing.md -> ## Tested Learnings` when messaging changed) reflects the shipped outcome.
