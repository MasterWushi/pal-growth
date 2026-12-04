# Spec 02: Custom `pal-growth` Skills Suite

```yaml
id: "02-growth-skills"
status: "pending"
depends_on:
  - "01-templates-and-blueprints"
estimated_steps: 15
target_files:
  - "skills/seo-direction/SKILL.md"
  - "skills/growth-propose/SKILL.md"
  - "skills/growth-execute/SKILL.md"
```

## Goal

Author the 3 custom `pal-growth` skills (`seo-direction`, `growth-propose`, `growth-execute`) following `palsync` progressive-disclosure conventions (`SKILL.md` YAML frontmatter `name` + concise `description`, deterministic checks over guessing, no secret leaks, and strict alignment with Spec 01 templates).

---

## Hard Constraints (Enforced Inside Skills)

1. **YAML Frontmatter:** Every `skills/*/SKILL.md` must begin on line 1 with `---`, contain exact `name:` and `description:` keys from `specs/MASTER_PLAN.md` (Sections 3.2–3.4), and close with `---`.
2. **Never Invoke Sync/Server CLI from Bash:** Skills must instruct agents to use `pal_push` (MCP tool) — never `palsync push`, `palsync pull`, `palsync status`, `palsync validate`, `palsync test`, or `pkill`/`kill` on `palsync`. Offline helpers (`palsync seo ...`, `palsync audithelm ...`, `palsync verify`, `palsync doctor`, `palsync preview`, `palsync screenshot`, `palsync lighthouse`, `palsync regression`, `palsync impact context`, `palsync seo-verify`) are permitted.
3. **Never Reference Banned Analytics:** Do NOT install, suggest, or reference `ab-testing` or `conversion-tracking`.
4. **Never Invoke Banned `impeccable` Commands:** Explicitly forbid `/impeccable live` and `/impeccable generate` (and `ui-replicate` / `anti-slop.md` in `growth-execute`).
5. **Exact Template Paths (Post-Install):** Inside target repos, skills reference `.agents/growth-templates/{STRATEGY.template.md,PROPOSAL.template.md,BLUEPRINTS.md}` and `.agents/product-marketing.md`, `.agents/competitors/<slug>.md`, `STRATEGY.md`, `PRODUCT.md`, `DESIGN.md`, `proposals/NNN-<slug>.md`.

---

## Step-by-Step Execution Plan (15 Steps)

1. Read `AGENTS.md` and `specs/MASTER_PLAN.md` (Sections 1, 3.2, 3.3, 3.4).
2. Read `templates/CLAUDE.growth.md` and `templates/STRATEGY.template.md` from Spec 01 to align exact section names and rules.
3. Read `templates/PROPOSAL.template.md` and `templates/BLUEPRINTS.md` from Spec 01 to align exact metadata fields, proposal types, statuses, and blueprint wiring steps.
4. Draft and write `skills/seo-direction/SKILL.md`:
   - Exact YAML frontmatter (`name: seo-direction` + description).
   - Step 1 Prerequisites: read `.agents/product-marketing.md` (STOP if missing), `.agents/competitors/*.md` (flag missing or `>90` days old), and existing `STRATEGY.md`.
   - Step 2 Pull Telemetry (AuditHelm): GSC `queryPages`, crawl inventory (`getCrawlPages`), AI Visibility (`competitors_domain`, tracked AI Overview citations, LLM mentions, GBP info/reviews for VoC). Explicitly state AuditHelm has no on-demand `keyword_difficulty`, `search_volume`, or `domain_intersection` — never fabricate KD or volume.
   - Step 3 Map Site Templates & 80/20 Tiers: group crawled URLs by PalBuilder template/archetype; assign Tier 1 (max 5–10 money pages), Tier 2 (supporting/compare), or Tier 3 (long-tail/blog).
   - Step 4 Qualify Existing GSC Queries: classify Money/Target, Support, or Do-Not-Chase. Hard rule: Business Relevance `< 60/100` -> `STRATEGY.md -> Do-Not-Chase` regardless of impressions or position.
   - Step 5 Live SERP & Competitor Gap Discovery (`web-research-mcp`): validate 5–15 high-relevance candidates + comparison clusters (`[Competitor] alternative`, `[Us] vs [Competitor]`, `[A] vs [B]`); apply Weak-SERP Proxy (forums, thin local directories, outdated posts `>2 yrs`, generic aggregators) to mark `Winnable` / `Quick Win` and record `Required SERP Format`.
   - Step 6 Cannibalization & 1-Cluster-Per-URL Map: assign 1 primary cluster per URL; specify resolution (`consolidate + redirect`, `differentiate intent`, or `canonicalize + re-link`).
   - Step 7 Output Contract: write/update `STRATEGY.md` using `.agents/growth-templates/STRATEGY.template.md`. Never edit site code.
5. Audit `skills/seo-direction/SKILL.md` against all 7 Master Plan bullets and check progressive-disclosure clarity.
6. Draft and write `skills/growth-propose/SKILL.md`:
   - Exact YAML frontmatter (`name: growth-propose` + description).
   - Hard Rule: strictly read-only on site code (`pages/`, `fragments/`, `styles/`, `workflows/`, `pal.json`). Only writes inside `proposals/`.
   - Prerequisites: read `STRATEGY.md` (STOP if missing), `.agents/product-marketing.md`, `PRODUCT.md`, `DESIGN.md`, and existing `proposals/*.md` (prevent duplicates).
   - Read-Only Diagnostics supporting 4 scopes (`site-wide`, `template:<name>`, `url:<path>`, `new-pages`):
     - SEO/GEO via `palsync` `seo-triage`, `seo-striking`, `seo-geo` — hard-filtering out every query in `STRATEGY.md -> Do-Not-Chase`.
     - Visual baseline via `palsync screenshot` at `1440px`, `768px`, and `390px` (2–3 sample URLs for templates).
     - CRO via `cro` skill using `.agents/product-marketing.md` + AuditHelm qualified queries + baseline screenshots.
     - Design via read-only `/impeccable critique` and `/impeccable audit` (`Persuade` for marketing/pricing, `Read` for docs/blog, `Operate` for console UI).
     - Impact check via `palsync impact context` for shared fragment/CSS proposals.
   - Atomic Granularity: one issue/page/template per file; valid types `template-update`, `tier1-page-optimize`, `tier2-page-refresh`, `new-page` (using `.agents/growth-templates/BLUEPRINTS.md`; requires `<90`-day competitor dossier for comparison), `tech-seo`.
   - Evidence Discipline: cite source for every metric, proof point, or rival claim (AuditHelm GSC, `web-research-mcp` URL, `.agents/product-marketing.md`); never invent testimonials, numbers, or pricing.
   - Output Contract: write `proposals/NNN-<slug>.md` using `.agents/growth-templates/PROPOSAL.template.md` (`Status: DRAFT`) and present a priority-sorted index reminding the user to flip approved items to `Status: APPROVED`.
7. Audit `skills/growth-propose/SKILL.md` against all 6 Master Plan bullets.
8. Draft and write `skills/growth-execute/SKILL.md`:
   - Exact YAML frontmatter (`name: growth-execute` + description).
   - Step 0 — Approval Gate (Hard Stop): read `proposals/NNN-<slug>.md`, confirm `Status: APPROVED` (if `DRAFT` or anything else, STOP immediately). Load `STRATEGY.md`, `.agents/product-marketing.md`, `PRODUCT.md`, `DESIGN.md`, referenced `.agents/competitors/*.md`, and `palbuilder-frontend` plumbing (`c-tags`, `cpresource`, `browser-js`, `css-conventions.md`). Ignore `ui-replicate` and `anti-slop.md`.
   - Step 1 — Sequential Implementation Passes (Never Blended):
     - `new-page` wiring from `.agents/growth-templates/BLUEPRINTS.md` (`pages/<slug>.html`, `workflows/` + `pal.json`, `sitemap.xml`, 2–3 contextual internal links).
     - Pass A (SEO/GEO): `palsync` `seo-fix` / `seo-autofix` (`<title>`, meta, canonical, single `<h1>`, heading outline, JSON-LD, GEO answer blocks, internal links; zero `Do-Not-Chase` queries).
     - Pass B (Copy/CRO): `copywriting` / `copy-editing` (or `competitors` for vs/alternative pages); facts/proof strictly from `.agents/product-marketing.md` and dated competitor dossiers.
     - Pass C (Design — `impeccable`): `tier1-page-optimize` / `template-update` -> `/impeccable layout` -> targeted steering (`bolder`/`distill`/`typeset`) -> `polish`; `tier2-page-refresh` / `new-page` -> `/impeccable normalize` + `polish` only.
     - NO-CLOBBER RULE: preserve Pass A's `<h1>`/headings/JSON-LD, preserve Pass B's approved headline/CTA copy verbatim, output valid PalBuilder `c-tags` & `cpresource`; never invoke `/impeccable live` or `generate`.
   - Step 2 — Push to Test Instance & Deterministic Verification: local lint (`seoLocal`, pal AST checks) -> `pal_push` (test instance, not prod) -> `palsync preview` -> `npx impeccable detect` on rendered HTML + modified CSS (exit code 2 blocks -> Pass C) -> `palsync seo-verify` (fail -> Pass A) -> `palsync lighthouse` (fail -> Pass A/C) -> `palsync screenshot` at `1440px`, `768px`, `390px` (2–3 URLs for `template-update`) -> `palsync regression` / `completionGate`.
   - Step 3 — Receipt & Memory Writeback: set proposal `Status: SHIPPED_TEST` and append `## Verification Receipt` (modified files, gate results, Lighthouse scores, screenshot paths); append to `STRATEGY.md -> Decision Log` (and `.agents/product-marketing.md -> Tested Learnings` if messaging changed).
9. Audit `skills/growth-execute/SKILL.md` against all 4 steps and Master Plan constraints.
10. Run YAML frontmatter validation across all 3 `skills/*/SKILL.md` files.
11. Run automated cross-reference check verifying every template path, proposal status, blueprint ID, and `impeccable` mode name matches Spec 01.
12. Run negative constraint check ensuring zero mentions of `ab-testing` or `conversion-tracking` and zero unsafe bash sync commands (`palsync push`).
13. Fix any gaps or mismatches discovered in Steps 10–12.
14. Re-run the Signs of Success check script (max **3** test-fix attempts; if still failing on attempt 3, set `"status": "blocked"` in `specs/manifest.json` and stop with the exact error).
15. Once the check script exits `0`, update `specs/manifest.json` (`"status": "passed"`, `"attempts": <n>`) and `specs/02-growth-skills.md` (`status: "passed"`), then commit Spec 02's deliverables and spec status (`git add skills/ specs/manifest.json specs/02-growth-skills.md && git commit -m "feat(spec-02): add seo-direction, growth-propose, and growth-execute skills"`).

---

## Signs of Success

All 3 `SKILL.md` files exist, have valid YAML frontmatter, pass cross-reference checks, and pass the following script with exit code `0`:

```bash
set -euo pipefail

for skill in seo-direction growth-propose growth-execute; do
  f="skills/$skill/SKILL.md"
  test -s "$f" || { echo "MISSING or EMPTY: $f"; exit 1; }
  python3 - "$f" "$skill" <<'PY'
import sys, re
path, expected_name = sys.argv[1], sys.argv[2]
text = open(path, encoding="utf-8").read()
m = re.match(r"^---\n(.*?)\n---\n", text, re.S)
assert m, f"{path}: missing valid --- YAML frontmatter"
fm = m.group(1)
assert re.search(rf"^name:\s*{re.escape(expected_name)}\s*$", fm, re.M), f"{path}: invalid name"
assert re.search(r"^description:\s*\S+", fm, re.M), f"{path}: missing description"
PY
done

# Key domain checks per skill
grep -q '60/100' skills/seo-direction/SKILL.md
grep -q 'web-research-mcp' skills/seo-direction/SKILL.md
grep -q 'Do-Not-Chase' skills/seo-direction/SKILL.md
grep -q '.agents/growth-templates/STRATEGY.template.md' skills/seo-direction/SKILL.md

grep -q 'Status: DRAFT' skills/growth-propose/SKILL.md
grep -q 'Status: APPROVED' skills/growth-propose/SKILL.md
grep -q 'palsync impact' skills/growth-propose/SKILL.md
grep -q '1440' skills/growth-propose/SKILL.md
grep -q '.agents/growth-templates/PROPOSAL.template.md' skills/growth-propose/SKILL.md

grep -q 'Status: APPROVED' skills/growth-execute/SKILL.md
grep -q 'Status: SHIPPED_TEST' skills/growth-execute/SKILL.md
grep -q 'pal_push' skills/growth-execute/SKILL.md
grep -q 'impeccable detect' skills/growth-execute/SKILL.md
grep -q 'NO-CLOBBER' skills/growth-execute/SKILL.md || grep -qi 'no-clobber' skills/growth-execute/SKILL.md
grep -q 'Tested Learnings' skills/growth-execute/SKILL.md

# Negative constraints
! grep -rnE '\b(ab-testing|conversion-tracking)\b' skills/ \
  || { echo "Forbidden analytics skill reference found"; exit 1; }
! grep -rnE 'palsync\s+(push|pull|status|validate|test)\b' skills/ \
  || { echo "Unsafe palsync sync/server CLI command found in skills/"; exit 1; }

# Cross-spec consistency with Spec 01 templates
for tmpl in STRATEGY.template.md PROPOSAL.template.md BLUEPRINTS.md; do
  test -f "templates/$tmpl" || { echo "Missing Spec 01 template: templates/$tmpl"; exit 1; }
done
for ptype in template-update tier1-page-optimize tier2-page-refresh new-page tech-seo; do
  grep -qF "$ptype" skills/growth-propose/SKILL.md || { echo "growth-propose missing type: $ptype"; exit 1; }
done

echo "SPEC 02 PASSED"
```
