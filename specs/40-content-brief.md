# Spec 40: Content Brief from the Live Search Results

```yaml
id: "40-content-brief"
status: "pending"
depends_on:
  - "39-keyword-targeting"
estimated_steps: 5
target_files:
  - "templates/BLUEPRINTS.md"
  - "skills/growth-execute/SKILL.md"
  - "skills/growth-propose/SKILL.md"
  - "MASTER_PLAN.md"
  - "README.md"
  - "specs/26-v3-verification.md"
```

Read `specs/COMMON_V4.md` first.

## Goal

Before the Copy lane writes a new page or rewrites a page for a keyword, it makes a content brief from the live top-10 results. The page then answers the search better than the pages that rank now. No shipped file is added: the brief format is a new section in `templates/BLUEPRINTS.md`.

## Brief format (`## Content Brief (reference for growth-execute Copy lane)` in `BLUEPRINTS.md`)

The brief is saved to `.palsync/growth-briefs/NNN-<slug>.md` in the target workspace.

1. **Target:** primary keyword, secondary keyword (from the keyword map), intent, page type, goal metric.
2. **Top-10 results:** for each result: URL, content type, format, angle, main headings. Read with `web-research-mcp`.
3. **Must cover:** subtopics and questions that most top results cover, plus "People also ask" questions when the results show them.
4. **Information gain:** what this page adds that the top results do not (first-hand experience, real numbers, a tool, a better comparison, a clear price). At least one item. Use only facts from `.agents/product-marketing.md` or the owner. Never invent proof.
5. **Outline:** `H1` (with the primary keyword) and `H2`/`H3` headings (secondary keyword in one `H2`). Use question headings and tables where they answer a question, because AI answers cite them more often.
6. **Trust (E-E-A-T):** author or company proof, reviews, dates, sources.
7. **Title and meta description:** title near 60 characters or fewer with the primary keyword first where natural; meta description near 155 characters or fewer with a reason to click.
8. **Internal links:** link to the hub and from 2-3 related pages (keyword map, `## Hubs`), with varied link text.
9. **Conversion:** the main call to action and the objection that the page must answer (from `.agents/product-marketing.md`).
10. **Do not:** set a word-count target, or use a keyword from another page's map row as a target.

## Required changes

1. `BLUEPRINTS.md`: add the section above. Each blueprint points to it.
2. `growth-execute` Copy lane: for `new-page`, `tier1-page-optimize`, and `tier2-page-refresh` with copy changes, a brief must exist before copy is written. Make one when it does not exist. Copy gate checks: primary keyword in title, `H1`, and first paragraph; each "Must cover" item covered; the information gain item present.
3. `growth-propose`: a keyword proposal notes `Brief: required` in `## Builder Notes`.
4. `MASTER_PLAN.md`, `README.md`, spec 26 checks.

## Signs of Success

```bash
set -euo pipefail
grep -q "## Content Brief" templates/BLUEPRINTS.md
grep -qi "information gain" templates/BLUEPRINTS.md
grep -q "growth-briefs" skills/growth-execute/SKILL.md
grep -qi "word-count" templates/BLUEPRINTS.md
[ "$(ls templates | wc -l)" -eq 5 ]
```
