# Spec 01: Target Workspace Templates & Blueprints

```yaml
id: "01-templates-and-blueprints"
status: "pending"
depends_on: []
estimated_steps: 14
target_files:
  - "templates/CLAUDE.growth.md"
  - "templates/STRATEGY.template.md"
  - "templates/PROPOSAL.template.md"
  - "templates/BLUEPRINTS.md"
```

## Goal

Create the 4 template files under `templates/` that define `pal-growth`'s target-repo rules (`CLAUDE.growth.md`), SEO strategic plan schema (`STRATEGY.template.md`), CRM-ready Stage 1 proposal schema (`PROPOSAL.template.md`), and locked PalBuilder page archetypes (`BLUEPRINTS.md`).

---

## Hard Constraints (Carry Into Templates)

1. **Zero changes to `palsync`:** Overrides live strictly inside the target repo's `CLAUDE.md` between `<!-- pal-growth:start -->` and `<!-- pal-growth:end -->`. Reuse `palbuilder-frontend`, `palbuilder-seo`, and `palsync` deterministic primitives untouched.
2. **AuditHelm Telemetry Limits:** AuditHelm provides GSC (`queryPages`), `getCrawlPages`, and monthly DataForSEO snapshots only — **no** on-demand `keyword_difficulty`, `search_volume`, or `domain_intersection`. Live SERP/competitor checks must use `web-research-mcp`; never fabricate KD or search volume.
3. **AuditHelm-Only Analytics:** Assume no GA4, PostHog, or A/B testing APIs. Never install or reference `ab-testing` or `conversion-tracking`.
4. **No Local PalBuilder Rendering:** Workflows and JEXL evaluate server-side. Every visual/perf check follows:
   `edit -> pal_push` (server-side test instance, NOT prod) `-> palsync preview / screenshot (1440px, 768px, 390px) / lighthouse`.
5. **Context Boundaries (Anti-Drift):**
   - `PRODUCT.md` & `DESIGN.md`: brand tone, visual tokens, component patterns ONLY (no pricing, offers, or rival claims).
   - `.agents/product-marketing.md`: ICP, offers, pricing, proof points, VoC objections, competitor list, `## Tested Learnings`.
   - `.agents/competitors/<slug>.md`: dated rival dossiers with source URLs (`<90` days old before comparison pages).
   - `STRATEGY.md`: template map, 80/20 tiers, `Do-Not-Chase`, gaps, cannibalization/internal links, new-page backlog, `Decision Log`.

---

## Step-by-Step Execution Plan (14 Steps)

1. Read `AGENTS.md` and `specs/MASTER_PLAN.md` (Sections 1, 3.5, 3.6, 3.7, 3.8) to verify all rules and exact field names.
2. Confirm `templates/` directory structure and ensure no conflicting files exist.
3. Draft and write `templates/CLAUDE.growth.md` wrapped in `<!-- pal-growth:start -->` and `<!-- pal-growth:end -->` markers.
4. Ensure `templates/CLAUDE.growth.md` encodes all 5 mandatory behaviors:
   - Zero-touch overrides on `palsync` (ignore `ui-replicate` and `anti-slop.md`; filter `seo-*` skills through `STRATEGY.md -> Do-Not-Chase`).
   - Strict context file boundaries (`PRODUCT.md`/`DESIGN.md` vs `.agents/product-marketing.md` vs `.agents/competitors/*.md` vs `STRATEGY.md`) + AuditHelm-only analytics & `web-research-mcp` rule.
   - Two-stage approval workflow (`growth-propose` read-only `DRAFT` -> `growth-execute` only on `APPROVED`).
   - Sequential write lanes (`Pass A` SEO/GEO -> `Pass B` Copy/CRO -> `Pass C` Design) + No-Clobber Rule + ban on `/impeccable live` and `generate`.
   - Test-instance verification loop (`edit -> pal_push -> preview + npx impeccable detect` on rendered HTML `+ seo-verify + lighthouse + screenshot`).
5. Draft and write `templates/STRATEGY.template.md` with the 4-field metadata header (`Last Updated`, `Site Archetype`, `Primary Conversion Goal`, `Telemetry Sources`) and an explicit note on AuditHelm limits (no KD/volume/`domain_intersection`).
6. Include all 7 required sections/tables in `templates/STRATEGY.template.md`:
   1. `Site Template Map & 80/20 Tiers`
   2. `Do-Not-Chase` (Disqualified Queries & Topics, `< 60/100` Business Relevance threshold)
   3. `Competitor Landscape & Exploitable Gaps` (with `Dossier Date` and `<90d` freshness status)
   4. `Priority Existing Pages & Templates` (1 Primary Cluster Per URL)
   5. `Cannibalization & Internal Linking Fixes`
   6. `New Page Backlog` (SERP-Validated via `web-research-mcp`, with `Weak-SERP Signal`, `Required SERP Format`, `Blueprint`)
   7. `Decision Log`
7. Draft and write `templates/PROPOSAL.template.md` with the CRM-ready metadata header (`Status: DRAFT`, `Project Tracker ID`, `Type`, `Target URL / Slug`, `Scoped Files`, `Target Keyword Cluster` including `Do-Not-Chase` verification check, `Required Blueprint`).
8. Include all 5 required sections in `templates/PROPOSAL.template.md`:
   - `## Problem & Evidence (Copy to Project Tracker)` (AuditHelm Data, CRO/Visual Finding, SERP/Competitor Evidence)
   - `## Proposed Change (Copy to Project Tracker)` (Pass A, Pass B, Pass C)
   - `## Impact & Verification Plan` (Affected Pages + test-instance gates)
   - `## Approval Notes` (Reviewer Feedback)
   - `## Verification Receipt` (Filled by `growth-execute` after `SHIPPED_TEST`)
9. Draft and write `templates/BLUEPRINTS.md` extending `palsync`'s `web-page.html` + `web-workflow.js` conventions.
10. Define the 3 locked PalBuilder blueprints in `templates/BLUEPRINTS.md`:
    - `landing-service` (Hero, Problem->Outcome, Proof/Reviews, How It Works, FAQ + `FAQPage` JSON-LD, Final CTA)
    - `comparison` (Requires `<90`-day competitor dossier; Verdict Hero, Quick Comparison Table, Deep-Dive Differences, Who Should Choose Us vs. Them, Proof/Switching, FAQ + Final CTA)
    - `guide-aeo` (40–60 word Direct Answer Block under `<h1>`, Scannable H2/H3 body, Contextual Internal Links to Tier 1/2 pages, `Article` + `FAQPage` JSON-LD, Soft CTA)
11. Add the 5-step Mechanical Wiring Checklist to `templates/BLUEPRINTS.md` (`pages/<slug>.html`, `workflows/` + `pal.json`, `sitemap.xml`, 2–3 contextual internal links, test-instance verification).
12. Cross-check terminology consistency across all 4 files (`Status: DRAFT` / `APPROVED` / `SHIPPED_TEST`, blueprint names `landing-service` / `comparison` / `guide-aeo`, proposal types `template-update` / `tier1-page-optimize` / `tier2-page-refresh` / `new-page` / `tech-seo`).
13. Verify no banned references (`ab-testing`, `conversion-tracking`) or unverified instructions exist in any template.
14. Run the verification script below (max **3** test-fix attempts; if still failing on attempt 3, set `"status": "blocked"` in `specs/manifest.json` and stop with the exact error). Once it exits `0`, update `specs/manifest.json` (`"status": "passed"`, `"attempts": <n>`) and `specs/01-templates-and-blueprints.md` (`status: "passed"`), then commit only Spec 01's deliverables and spec status (`git add templates/ specs/manifest.json specs/01-templates-and-blueprints.md && git commit -m "feat(spec-01): add target workspace templates and blueprints"`).

---

## Signs of Success

All 4 files exist, pass cross-template consistency checks, and pass the following check script with exit code `0`:

```bash
set -euo pipefail

for f in \
  templates/CLAUDE.growth.md \
  templates/STRATEGY.template.md \
  templates/PROPOSAL.template.md \
  templates/BLUEPRINTS.md; do
  test -s "$f" || { echo "MISSING or EMPTY: $f"; exit 1; }
done

# CLAUDE.growth.md markers and core rules
head -n 1 templates/CLAUDE.growth.md | grep -qx '<!-- pal-growth:start -->'
tail -n 1 templates/CLAUDE.growth.md | grep -qx '<!-- pal-growth:end -->'
grep -q 'Do-Not-Chase' templates/CLAUDE.growth.md
grep -q 'pal_push' templates/CLAUDE.growth.md
grep -q 'impeccable detect' templates/CLAUDE.growth.md

# STRATEGY.template.md required headers & 7 sections
for pat in 'Last Updated' 'Site Archetype' 'Primary Conversion Goal' 'Telemetry Sources' \
  'Template Map' 'Do-Not-Chase' 'Competitor Landscape' 'Priority Existing' \
  'Cannibalization' 'New Page Backlog' 'Decision Log'; do
  grep -qi "$pat" templates/STRATEGY.template.md || { echo "STRATEGY missing: $pat"; exit 1; }
done

# PROPOSAL.template.md required metadata & 5 sections
for pat in 'Status: DRAFT' 'Project Tracker ID' 'Target URL' 'Scoped Files' \
  'Target Keyword Cluster' 'Required Blueprint' \
  '## Problem & Evidence (Copy to Project Tracker)' \
  '## Proposed Change (Copy to Project Tracker)' \
  '## Impact & Verification Plan' \
  '## Approval Notes' \
  '## Verification Receipt'; do
  grep -qF "$pat" templates/PROPOSAL.template.md || { echo "PROPOSAL missing: $pat"; exit 1; }
done

# BLUEPRINTS.md required blueprints & wiring checklist
for pat in 'web-page.html' 'web-workflow.js' 'landing-service' 'comparison' 'guide-aeo' \
  'FAQPage' 'Article' 'sitemap.xml' 'pal.json'; do
  grep -qF "$pat" templates/BLUEPRINTS.md || { echo "BLUEPRINTS missing: $pat"; exit 1; }
done

# Negative constraint check (must NOT promote ab-testing or conversion-tracking)
! grep -rnE '\b(ab-testing|conversion-tracking)\b' templates/ \
  || { echo "Forbidden analytics skill reference found"; exit 1; }

# Cross-template consistency check
for status in 'DRAFT' 'APPROVED' 'SHIPPED_TEST'; do
  grep -qF "$status" templates/CLAUDE.growth.md || { echo "CLAUDE.growth.md missing status: $status"; exit 1; }
done
for bp in 'landing-service' 'comparison' 'guide-aeo'; do
  grep -qF "$bp" templates/STRATEGY.template.md || { echo "STRATEGY.template.md missing blueprint: $bp"; exit 1; }
done

echo "SPEC 01 PASSED"
```
