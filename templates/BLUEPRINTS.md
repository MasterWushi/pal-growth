# PalBuilder Page Blueprints (`BLUEPRINTS.md`)

All new pages (`Type: new-page`) must extend `palsync`'s `web-page.html` and `web-workflow.js` conventions using one of the 3 locked blueprints below. Never invent ad-hoc page structures.

**Global PalBuilder Requirements:**
- Use valid PalBuilder `c-tags`, `cpresource` asset references, and `DESIGN.md` CSS tokens/classes (`palbuilder-frontend`).
- Workflows and JEXL expressions evaluate **server-side** (`web-workflow.js`). Never assume local HTML rendering.
- Keep exactly **one `<h1>`** per page and a clean `H1 -> H2 -> H3` outline.
- Ground all copy, offers, pricing, and proof in `.agents/product-marketing.md` (and `<90`-day `.agents/competitors/<slug>.md` dossiers for comparisons).

---

## Blueprint 1: `landing-service`

Use for Tier 1/2 core service, solution, or high-intent commercial landing pages extending `web-page.html` + `web-workflow.js`.

### Locked Section Structure

1. **Hero:**
   - Single `<h1>` matching the primary keyword cluster + outcome-led subhead.
   - Primary CTA (aligned with `STRATEGY.md -> Primary Conversion Goal`) + secondary low-friction CTA or trust strip.
2. **Problem -> Outcome:**
   - Frame the ICP pain from `.agents/product-marketing.md` (VoC objections) and map directly to the measurable outcome.
3. **Proof / Reviews:**
   - Verified testimonials, metrics, or case outcomes strictly sourced from `.agents/product-marketing.md` (never fabricated).
4. **How It Works:**
   - 3–4 scannable steps showing implementation or service delivery.
5. **FAQ + `FAQPage` JSON-LD:**
   - 4–6 real buyer/objection FAQs matching visible DOM content, backed by valid `FAQPage` JSON-LD schema.
6. **Final CTA:**
   - High-contrast conversion band reinforcing value prop and risk reversal.

---

## Blueprint 2: `comparison`

Use for `[Us] vs [Competitor]` and `[Competitor] alternative` pages extending `web-page.html` + `web-workflow.js`.

> **Mandatory Prerequisite:** You MUST read a dated `.agents/competitors/<slug>.md` dossier that is **`<90` days old** with verified source URLs before generating or editing a `comparison` page. If missing or stale (`>=90` days), STOP and refresh the dossier via `competitor-profiling` + `web-research-mcp` first.

### Locked Section Structure

1. **Verdict Hero:**
   - Single `<h1>` targeting the comparison cluster + concise, objective summary verdict.
   - Primary CTA + link to quick comparison table.
2. **Quick Comparison Table:**
   - Scannable side-by-side matrix (capabilities, pricing model, support, ideal fit) using only verified facts from `.agents/product-marketing.md` and `<90d` competitor dossiers.
3. **Deep-Dive Differences:**
   - 3–5 H2 sections comparing specific workflows, architecture, or service dimensions.
4. **Who Should Choose Us vs. Them:**
   - Honest, balanced fit criteria (`Choose <Us> if...` / `Choose <Competitor> if...`) to build buyer trust.
5. **Proof / Switching:**
   - Migration steps, switching support, and verified customer proof from `.agents/product-marketing.md`.
6. **FAQ + Final CTA:**
   - Switching/pricing/contract FAQs with `FAQPage` JSON-LD, followed by the final CTA band.

---

## Blueprint 3: `guide-aeo`

Use for Tier 2/3 educational guides, definitions, and Answer Engine Optimization (AEO/GEO) pages extending `web-page.html` + `web-workflow.js`.

### Locked Section Structure

1. **`<h1>` + Direct Answer Block (40–60 words):**
   - Place a concise, self-contained **40–60 word Direct Answer Block** immediately under `<h1>` so search engines and AI Overviews can extract a complete answer verbatim.
2. **Scannable H2/H3 Body:**
   - Structured headings framed around real sub-questions, short paragraphs, bullet lists, and comparison/summary tables where helpful.
3. **Contextual Internal Links to Tier 1/2 Pages:**
   - 2–3 natural, descriptive contextual links pointing upward to the relevant `landing-service` (Tier 1) and `comparison` (Tier 2) pages defined in `STRATEGY.md`.
4. **`Article` + `FAQPage` JSON-LD:**
   - Include valid `Article` schema (headline, author/publisher, dates) AND `FAQPage` schema matching visible FAQ items.
5. **Soft CTA:**
   - Non-intrusive mid-page or end-of-article CTA bridging readers to the primary conversion flow.

---

## Mechanical Wiring Checklist (5 Steps for Every `new-page`)

Complete all 5 steps in order before running verification gates:

1. **Create Page File (`pages/<slug>.html`):**
   - Clone the locked section skeleton (`landing-service`, `comparison`, or `guide-aeo`) following `web-page.html` conventions (`c-tags`, `cpresource`, `DESIGN.md` tokens).
2. **Wire Route & Manifest (`workflows/` + `pal.json`):**
   - Add or update the route handler in `workflows/` following `web-workflow.js` conventions and register the page/route entry in `pal.json`.
3. **Update `sitemap.xml`:**
   - Add the new canonical URL entry to `sitemap.xml` with appropriate priority/lastmod.
4. **Add 2–3 Contextual Internal Links:**
   - Update 2–3 existing related pages (per `STRATEGY.md -> Priority Existing Pages` / `Cannibalization & Internal Linking Fixes`) to link to the new `/<slug>` using descriptive anchor text.
5. **Verify on PalBuilder Test Instance:**
   - Run `seoLocal` / pal AST lint -> `pal_push` (test instance, NOT prod) -> `palsync preview` + `npx impeccable detect` -> `palsync seo-verify` -> `palsync lighthouse` -> `palsync screenshot` (`1440px`, `768px`, `390px`) -> `palsync regression` / `completionGate`.
