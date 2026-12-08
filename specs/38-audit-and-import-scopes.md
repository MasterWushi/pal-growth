# Spec 38: `audit` and `import` Scopes in `growth-propose`

```yaml
id: "38-audit-and-import-scopes"
status: "pending"
depends_on:
  - "37-proposal-hygiene"
estimated_steps: 6
target_files:
  - "skills/growth-propose/SKILL.md"
  - "templates/PROPOSAL.template.md"
  - "MASTER_PLAN.md"
  - "README.md"
  - "specs/26-v3-verification.md"
```

Read `specs/COMMON_V4.md` first.

## Goal

Add two scopes to `growth-propose`. Do not add a skill. Put the long procedure in a new reference section of `templates/PROPOSAL.template.md`: `## Audit and Import (reference for growth-propose; not part of a proposal)`. `SKILL.md` keeps a short pointer.

## `audit` scope (check all proposals together)

Read-only on site code. It writes only to proposal files, `proposals/README.md`, and the Decision Log. It reports each problem with the fix it made, or with the owner decision that it needs.

1. References to a proposal id that does not exist (`Depends on`, `Supersedes`, `Reverts`, text).
2. Missing `Depends on` links: two open proposals that change the same `Scoped Files`, where one must ship first.
3. Duplicate work: two open proposals with the same target URL and the same change, or the same `AuditHelm Finding`. Propose `REJECTED` with `duplicate of NNN:` for the weaker one. The owner decides.
4. Release order: for shared files, list the order that respects `Depends on` and score.
5. Old proposals: `DRAFT` older than 90 days, `Stale:` lines, and `SHIPPED_TEST` with no `Published:` date after 30 days.
6. Keyword conflicts: two open proposals that target the same primary keyword (spec 39 keyword map).
7. Missing fields: no `Goal Metric`, no `## Summary`, `Type` not in the valid list.

## `import` scope (turn an outside list into proposals)

Input: a file path or pasted text (a research document, meeting notes, a list from the owner). For each item:

1. Split the input into atomic items (one change each).
2. Compare each item with open and closed proposals, `STRATEGY.md`, `.agents/product-marketing.md`, and the live site pages and assets (`audithelm_crawl_pages`, a fetch of the live page). Drop the item when the site or the business already has it. Report `already exists: <where>`.
3. Remove items that a rule blocks (analytics or tracking tags, `Do-Not-Chase` topics, measured losses without new evidence). Report the rule.
4. Sort each kept item into an on-site `Type`, `off-site`, or `tracker-task`.
5. Write a `DRAFT` proposal for each kept item with the normal rules (score, forecast, goal metric, plain language). Add `- **Source:** <document name, date>`.
6. End with a table: item, result (`proposal NNN` / `dropped`), reason.

## Required changes

1. Add both scopes to the scope list in `growth-propose` Step 2 with one-line descriptions and a pointer to the reference section.
2. Add the reference section to the template.
3. Add `Source` as an optional header field in the template.
4. Update `MASTER_PLAN.md` and `README.md` (scope list).

## Signs of Success

```bash
set -euo pipefail
grep -q "\`audit\`" skills/growth-propose/SKILL.md
grep -q "\`import\`" skills/growth-propose/SKILL.md
grep -q "## Audit and Import" templates/PROPOSAL.template.md
grep -q "already exists" templates/PROPOSAL.template.md
grep -q "\*\*Source:\*\*" templates/PROPOSAL.template.md
grep -qi "import" README.md
```
