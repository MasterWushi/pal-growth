---
name: growth-execute
description: Stage 2 execution runner. Executes a single APPROVED proposal from proposals/NNN-slug.md using sequential SEO -> Copy -> Design lanes on top of palbuilder-frontend, pushes to the PalBuilder test instance, runs deterministic verification gates, and outputs a review receipt.
---

# `growth-execute` — Stage 2 Approved Proposal Runner

Execute **one** human-approved proposal (`proposals/NNN-<slug>.md`) using strict sequential lanes (**Pass A -> Pass B -> Pass C**), verify everything against the PalBuilder **test instance**, and record a verification receipt.

## Hard Rules

- **Approval Gate:** Only execute a proposal whose header line `- **Status:**` holds the value `APPROVED` (see Step 0 for the parse rule).
- **Sequential Write Lanes & NO-CLOBBER Rule:** Never blend SEO, Copy, and Design edits in one pass. Later passes must never overwrite earlier passes' protected outputs.
- **No Local Rendering:** PalBuilder workflows and JEXL evaluate server-side. Never trust local file inspection alone; always push to the test instance via `pal_push` and verify rendered output.
- **Banned Modes & Files:**
  - Ignore `palbuilder-frontend`'s `ui-replicate` and `anti-slop.md`.
  - Never invoke `/impeccable live` or `/impeccable generate`.
  - Never install or reference external experimentation or conversion tracking skills.
  - Never run `palsync` sync/server CLI subcommands (`push`, `pull`, `status`, `validate`, `test`, or `pkill`/`kill` on `palsync`) from bash — use the `pal_push` MCP tool.

---

## Step 0: Approval Gate (Hard Stop)

1. Read the single target proposal file `proposals/NNN-<slug>.md`.
   - **Read the status value** from the header line that starts with `- **Status:**`:
     1. Take the text after `**Status:**`.
     2. Remove all backticks.
     3. Legacy files: if the value starts with a second `Status:` label, remove that label.
     4. Legacy files: remove a trailing lifecycle note in the form `*( ... )*`.
     5. Trim spaces.
   - **HARD STOP:** Continue only if the result is exactly `APPROVED`. If the `**Status:**` line is missing, or the value is `DRAFT`, `SHIPPED_TEST`, or anything other than `APPROVED`, **STOP immediately** without editing any files.
2. Confirm the proposal's `Target Keyword Cluster` is NOT in `STRATEGY.md -> Do-Not-Chase`.
3. Load required context strictly within boundaries:
   - `STRATEGY.md` (tiers, `Do-Not-Chase`, 1-cluster-per-URL map, `Decision Log`).
   - `.agents/product-marketing.md` (ICP, offers, pricing, verified proof points, VoC objections, `## Tested Learnings`).
   - `PRODUCT.md` and `DESIGN.md` (brand tone, visual tokens, component patterns only).
   - Referenced `.agents/competitors/<slug>.md` dossiers. For `comparison` pages, verify the dossier is **`<90` days old**; if missing or stale, STOP and refresh the dossier before executing.
   - `palbuilder-frontend` plumbing (`c-tags`, `cpresource`, `browser-js`, `css-conventions.md`). Ignore `ui-replicate` and `anti-slop.md`.

---

## Step 1: Sequential Implementation Passes (Never Blended)

Operate strictly on the proposal's `Scoped Files`, executing each lane completely before starting the next.

### Pre-Pass for `Type: new-page` — Blueprint & Mechanical Wiring

If `Type: new-page`, follow `.agents/growth-templates/BLUEPRINTS.md` (5-step Mechanical Wiring Checklist) first:
1. Clone the locked blueprint (`landing-service`, `comparison`, or `guide-aeo`) extending `web-page.html` + `web-workflow.js` into `pages/<slug>.html`.
2. Wire the route handler in `workflows/` (`web-workflow.js` conventions) and register it in `pal.json`.
3. Add the canonical URL to `sitemap.xml`.
4. Add 2–3 contextual internal links from existing related pages per `STRATEGY.md`.

### Pass A — SEO / GEO Lane

Run `palsync` `seo-fix` / `seo-autofix` to implement the proposal's Pass A scope:
- `<title>` tag and meta description
- Canonical URL tag
- Exactly **one `<h1>`** and clean `H1 -> H2 -> H3` heading outline
- Valid JSON-LD (`FAQPage`, `Article`, or service schema matching visible DOM content)
- 40–60 word GEO direct-answer blocks (where specified, e.g., `guide-aeo`)
- Contextual internal links
- Verify zero `STRATEGY.md -> Do-Not-Chase` queries are targeted.

### Pass B — Copy / CRO Lane

Run `copywriting` and `copy-editing` (plus `competitors` for vs/alternative comparison pages) to implement the proposal's Pass B scope:
- Ground every claim, offer, pricing tier, VoC objection response, and customer proof point strictly in `.agents/product-marketing.md` and `<90`-day `.agents/competitors/<slug>.md` dossiers.
- **NO-CLOBBER:** Keep Pass A's `<h1>` tag, heading outline, canonical, and JSON-LD structure intact.

### Pass C — Design Lane (`impeccable`)

Apply `impeccable` design refinements matching the proposal `Type`:
- **`tier1-page-optimize` or `template-update`:**
  - `/impeccable layout` -> targeted steering (`/impeccable bolder`, `/impeccable distill`, or `/impeccable typeset`) -> `/impeccable polish`.
- **`tier2-page-refresh` or `new-page`:**
  - `/impeccable normalize` + `/impeccable polish` only.
- **NO-CLOBBER RULE (Strict):**
  - Preserve Pass A's `<h1>`, heading hierarchy, and JSON-LD untouched.
  - Preserve Pass B's approved headline, subhead, and CTA copy verbatim.
  - Output only valid PalBuilder `c-tags`, `cpresource` asset references, `browser-js`, and `DESIGN.md` CSS tokens/conventions.
  - Never invoke `/impeccable live` or `/impeccable generate`.

---

## Step 2: Push to Test Instance & Deterministic Verification

Run all verification gates in exact order (never skip a gate; never push to published production):

1. **Local Lint:** Run `seoLocal` and pal AST checks on modified files. Fix any local syntax or AST errors.
2. **Test-Instance Push (`pal_push`):** Call the `pal_push` MCP tool to push changes to the PalBuilder **test instance** (never prod). Fix any server-side validation/JEXL errors if reported.
3. **Preview & Pattern Detection:**
   - Run `palsync preview` against the test instance to obtain the rendered HTML.
   - Run `npx impeccable detect` on the **rendered HTML** plus modified CSS files.
   - **Hard Gate:** If `npx impeccable detect` exits with code **`2`**, execution is blocked — return to **Pass C**, resolve the flagged patterns while obeying the NO-CLOBBER rule, re-push via `pal_push`, and re-run `npx impeccable detect`.
4. **SEO Verification:** Run `palsync seo-verify`. If it fails, return to **Pass A** to fix, re-push, and re-verify.
5. **Lighthouse Audit:** Run `palsync lighthouse`. If scores/audits fail thresholds, return to **Pass A** or **Pass C** to remediate, re-push, and re-verify.
6. **Multi-Viewport Visual Check:** Run `palsync screenshot` at **`1440px`**, **`768px`**, and **`390px`**. Use the `growth-propose` **WEB page routing** and **Widths** method (`../<page>` plus `expect`; Playwright for exact widths). A capture without `STATE: VERIFIED` does not pass this step. For `template-update`, capture **2–3 representative URLs** sharing the template. Inspect for overflow, clipping, contrast, or layout regressions.
7. **Regression & Completion:** Run `palsync regression` and `completionGate`.

---

## Step 3: Receipt & Memory Writeback

Once all Step 2 gates pass:

1. Update `proposals/NNN-<slug>.md`:
   - Rewrite the header status line as exactly `- **Status:** SHIPPED_TEST`. Write only the value: drop any legacy second `Status:` label and any same-line lifecycle note.
   - Fill `## Verification Receipt` (matching `.agents/growth-templates/PROPOSAL.template.md`):
     - `Executed At` date (`YYYY-MM-DD`)
     - `Modified Files` list
     - `Gate Results` (`seoLocal`/Pal AST, `pal_push` test instance ID, `npx impeccable detect`, `palsync seo-verify`, `palsync lighthouse` scores, `palsync regression` / `completionGate`)
     - `Screenshot Paths` (`1440px`, `768px`, `390px`)
     - `Writeback` confirmation
2. **Strategy Writeback:** Append a dated row to `STRATEGY.md -> ## 7. Decision Log` documenting the proposal ID, target URL/template, summary of changes, and `SHIPPED_TEST` status.
3. **Product Marketing Writeback (conditional):** If the proposal changed messaging, value propositions, headline/CTA framing, or objection handling, append a concise entry to `.agents/product-marketing.md -> ## Tested Learnings` recording what shipped for future reference.
4. Present the `## Verification Receipt` summary and remind the user that changes are verified on the **test instance** (`SHIPPED_TEST`) and ready for their final production publish decision.
