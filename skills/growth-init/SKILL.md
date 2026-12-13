---
name: growth-init
description: First-run pal-growth onboarding in one command. Runs the AuditHelm and Search Console check, business profile gate, product-marketing, brand/design context (impeccable), dated competitor dossiers, keyword research + STRATEGY.md (seo-direction), and the first DRAFT proposals (growth-propose). Resumes where a past run stopped. Never runs growth-execute.
---

# `growth-init` — First-Run Onboarding

Run the full `pal-growth` onboarding once, in order, and stop at the first proposal index. If a past run stopped, continue from the first step that is not done.

## Hard Rules

- **Load each sub-skill; never paraphrase it.** In Claude Code, load the sub-skill with the Skill tool. In other agents (`codex`, `pi`, `opencode`, ...), read `.agents/skills/<name>/SKILL.md` in full before the step. Never do a step from memory.
- **Never run `growth-execute`.** This skill ends at the proposal index. Execution needs an owner `APPROVED` status, one proposal at a time.
- **Resume, do not redo.** An artifact that exists and is complete is not overwritten. To refresh it, ask the owner first.
- **Write lanes:** `growth-init` itself writes only `.palsync/growth-init.md`, `.palsync/growth-profile.json`, `.palsync/growth-checklist.md` (Step 0b, only when missing), and, in Step 4, `.palsync/seo-context.md` (only if it holds placeholders). Never put `.palsync/growth-profile.json` under `.palsync/cache/` or write it into `.agents/product-marketing.md`. The sub-skills write their own artifacts. `seo-direction` writes `.palsync/growth-keywords.json`.
- **No site code:** Never edit `pages/`, `fragments/`, `styles/`, `workflows/`, `scripts/`, `pal.json`, or `sitemap.xml`. Never run `palsync` sync/server CLI subcommands (`push`, `pull`, `status`, `validate`, `test`, or `pkill`/`kill` on `palsync`) from bash. Use `pal_*` MCP tools.
- **Analytics rule:** Never add analytics or tracking tags or tools. Do not use third-party analytics data (for example GA4). Use the owner's first-party analytics source only after its contract is recorded and the owner has configured it. Until then, measure with AuditHelm GSC, AuditHelm AI visibility data, and self-reported attribution answers the owner supplies, and state the gap. Use live web search for live SERP and competitor research.
- **Show, then ask:** At each human checkpoint, show the facts or results first, then ask. Ask one checkpoint at a time.

---

## Resume Table

Before Step 0, read `.palsync/growth-init.md` (if present) and run each check below. Skip a step only when its check passes. After each step, update its row in `.palsync/growth-init.md`.

| Step | Artifact that proves it is done | Check |
|---|---|---|
| 0b Business profile | `.palsync/growth-profile.json`, `.palsync/growth-checklist.md` | Valid JSON with `businessType`, `salesMotion`, `primaryConversion`, `market`, and `confirmedAt`; the checklist file exists. |
| 1 Product marketing | `.agents/product-marketing.md` | File exists, has ICP, offers, pricing, proof (plus services/service areas for `local-service`, or products/ICP/market otherwise), and `.palsync/growth-init.md` records the owner confirmation. |
| 2 Brand and design | `PRODUCT.md`, `DESIGN.md` | Both files exist and are not empty. |
| 3 Competitor dossiers | `.agents/competitors/<slug>.md` | One dated dossier for each key competitor in `product-marketing.md`, each `<90` days old. |
| 4 Strategy and keywords | `STRATEGY.md`, `.palsync/growth-keywords.json` | `STRATEGY.md` has tiers, `## Keyword Universe`, and `Do-Not-Chase`; the keyword store has rows; the owner confirmation is recorded. |
| 5 First proposals | `proposals/NNN-<slug>.md` | At least one proposal file exists and `.palsync/growth-init.md` marks Step 5 `done`. |
| 6 Hand back | none | Always run. |

Step 0 always runs; it is cheap and read-only. A rerun never pays for keywords again: if Step 4 passes its check, skip it, and `seo-direction` reuses the keyword store.

State file format (`.palsync/growth-init.md`):

```markdown
# growth-init progress
| Step | Status | Date | Notes |
|---|---|---|---|
| 0 Preflight | done | YYYY-MM-DD | clientId=..., GSC rows=..., keyword cap=$... |
| 0b Business profile | pending / done / blocked | YYYY-MM-DD | b2b-saas / sales-led / book-demo / United States |
| 1 Product marketing | pending / done / blocked | YYYY-MM-DD | owner confirmed pricing, proof, and market or service areas |
```

---

## Step 0: Preflight

1. Confirm that `pal_*` and `audithelm_*` MCP tools exist. If AuditHelm is not linked, load and run `audithelm-init`, then continue.
2. Get the client id with `audithelm_clients`. If more than one client matches, ask the owner which one.
3. **Search Console check:** call `audithelm_striking_distance` with `{"minImpressions":0,"minPos":0,"maxPos":100}`. Do not use the default bounds. If it returns no rows, stop. Tell the owner the human step: connect Search Console for this client in the AuditHelm UI, then run `/growth-init` again.
4. **Keyword check:** confirm that `audithelm_keyword_ideas` and `audithelm_keyword_metrics` exist. If one is missing, warn that keyword discovery is limited or keyword rows will be `unvalidated`, and continue. Before Step 4, tell the owner the per-client monthly keyword spend cap (`keywordMetricsMonthlyCapUsd`, default $2).
5. **Git check:** if the workspace has no `.git`, warn that changes cannot be rolled back and ask the owner once to run `git init` with a first commit (never run them unasked). Record `git: offered` or the answer in `.palsync/growth-init.md`, and do not ask again when that record exists. When `.git` exists, check that `.palsync/growth-data/` and `.palsync/growth-runs/` are in `.gitignore` and that `proposals/` and `STRATEGY.md` are tracked (`git ls-files`), and report the result.
6. Write the Step 0 row in `.palsync/growth-init.md`.

---

## Step 0b: Business Profile

1. Read `.palsync/growth-profile.json`. If it exists and has valid JSON with `businessType`, `salesMotion`, `primaryConversion`, `market`, and `confirmedAt`, skip to item 5 (checklist).
2. Otherwise, ask **one grouped question** (do not ask field by field) for all 4 fields (plus optional `dealSize`):
   - `businessType`: `b2b-saas` | `local-service` | `ecommerce` | `professional-services` | `publisher` | `other`
   - `salesMotion`: `sales-led` | `product-led` | `hybrid` | `call-or-visit` | `checkout`
   - `primaryConversion`: `book-demo` | `start-trial` | `sign-up` | `request-quote` | `call` | `purchase` | `subscribe` | `other`
   - `market`: `level` (`global` | `country` | `state` | `city`) and `value` (e.g., `"United States"` or `"Provo,Utah,United States"`), plus optional `dealSize` (free text or `unknown`)
3. Show the owner's answers back, write `.palsync/growth-profile.json`, and tell the owner to commit it (never store under `.palsync/cache/` and never copy into `.agents/product-marketing.md`):
   ```json
   {"version":1,"businessType":"b2b-saas","salesMotion":"sales-led","primaryConversion":"book-demo","market":{"level":"country","value":"United States"},"dealSize":"unknown","confirmedAt":"YYYY-MM-DD"}
   ```
4. If `businessType` is `other`, tell the owner it maps to the `generic` playbook (no type-specific evidence yet). The other values map to their own `PLAYBOOKS.md` sections.
5. **Checklist:** if `.palsync/growth-checklist.md` is missing, copy `.agents/growth-templates/CHECKLIST.template.md` there. Keep Phase A, B, and C, and only the Appendix A section whose `Profile:` line names the `businessType` (for `other` or `ecommerce`, the types the owner picks with the A.6 worksheet; an Appendix A section is kept by its `Profile:` line or the A.6 worksheet), plus A.7 for a multi-language or multi-region site. Never overwrite an existing file. A `type:` token in `Applies` never drops a row from a kept section: `type:` tokens are labels only. Copy a `growth` row with Status `N/A` and Evidence `optional (growth tier)` — `growth` wins when a row also has an `if:` token; copy every `core` row as `open`, regardless of any `if:` token. Do not copy `## Retired items` rows as checklist rows; copy that table as it is.
6. Record the Step 0b row in `.palsync/growth-init.md`.

---

## Step 1: Product Marketing

1. Load `product-marketing` (Skill tool, or `.agents/skills/product-marketing/SKILL.md`). Tell it the `businessType` from `.palsync/growth-profile.json`, and let it write `.agents/product-marketing.md`.
2. Make sure the file records ICP, offers, pricing, verified proof, VoC objections, and the competitor list. Record services and each service area (city and state) only when `businessType` is `local-service`; otherwise record products, ICP, and market.
3. **Human checkpoint:** show the recorded facts. Ask the owner to confirm pricing, proof, and service areas (if `local-service`) or products, ICP, and market. Record the answer in `.palsync/growth-init.md`.

---

## Step 2: Brand and Design

1. Load `impeccable`. `/impeccable` is one skill; `init` and `document` are its arguments, not separate skills.
2. Run `init`, or `document` if the site already has a design.
3. Tell it to read `.agents/product-marketing.md` first, and to keep `PRODUCT.md` and `DESIGN.md` to tone, tokens, and patterns only (no pricing, offers, or rival claims).
4. Never run `/impeccable live` or `/impeccable generate`.

---

## Step 3: Competitor Dossiers

1. Load `competitor-profiling` and use live web search for the research.
2. Write one `.agents/competitors/<slug>.md` for each key competitor in `.agents/product-marketing.md`. Date each dossier and cite a source for each fact. Tell `competitor-profiling` to write its landscape summary to `.agents/competitors/landscape-YYYY-MM-DD.md` (not `competitor-profiles/_summary.md`). If it writes the default path, move the file there and confirm the new path.
3. Refresh only dossiers that are missing or `>90` days old.

---

## Step 4: Strategy and Keyword Research

1. Load `seo-direction`. It runs keyword discovery and validation (`audithelm_keyword_ideas`, then `audithelm_keyword_metrics`), saves paid results in `.palsync/growth-keywords.json`, and writes `STRATEGY.md` with the `## Keyword Universe`.
2. **Human checkpoint:** show the 80/20 tiers, the top keyword clusters (volume, KD, target URL), and `Do-Not-Chase`. Ask the owner to confirm. Record the answer in `.palsync/growth-init.md`.
3. **`.palsync/seo-context.md`:** the `pal-growth` skills `seo-geo`, `seo-fix`, `seo-autofix`, and `growth-propose` read this file. If the file holds placeholders (the `audithelm-init` stub, for example `<what the site sells or does, one line>`), fill each line from `.agents/product-marketing.md` and `STRATEGY.md`: Product, Audience, Primary topics (top clusters), Competitors, Claims to avoid. Keep its format. If the file has real content, do not change it.

---

## Step 5: First Proposals

1. Load `growth-propose` with scope `site-wide`.
2. Let it write `proposals/NNN-<slug>.md` files with `- **Status:** DRAFT` and its score-sorted index.
3. Mark Step 5 `done` in `.palsync/growth-init.md`.

---

## Step 6: Hand Back

1. Show the proposal index first, with a link to each proposal file. Do not ask a question before the index.
2. Then list the open owner decisions (each proposal's `Owner decision needed:` field) and the human steps:
   - Review each proposal.
   - To approve one, set its line to `- **Status:** APPROVED`.
   - Then run `growth-execute` on one approved proposal.
3. **Due reminder (read-only):** Call the read-only `growth_measure_due` tool (CLI fallback: `pal-growth proposals due --json`) and relay its `due` ids: a proposal is due when it is `PUBLISHED` or `OWNER_DONE` and today is at least `Published:` plus `Measure After`; a valid `## Measurement` `Next Check:` overrides that date rule, so the proposal is due only on/after its `Next Check:` (and becomes due at `Next Check:` even before the date rule). Reply `N proposals due for measurement: <ids>. Run /growth-measure.` (or `0 proposals due for measurement.`). Relay any tool `warnings` as written. Never measure or change a proposal.
4. Update `.palsync/growth-init.md` and stop. Never run `growth-execute` from this skill.
