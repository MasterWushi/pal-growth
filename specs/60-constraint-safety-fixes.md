# Spec 60: Constraint Safety Fixes

```yaml
id: "60-constraint-safety-fixes"
status: "pending"
depends_on:
  - "59-playbook-generated-checklist"
estimated_steps: 6
target_files:
  - "src/mcp/audithelmTools.js"
  - "test/audithelm.test.js"
  - "test/seoSkills.test.js"
  - "skills/palbuilder-seo/references/seo-rules.md"
  - "skills/growth-propose/SKILL.md"
  - "skills/growth-execute/SKILL.md"
  - "skills/growth-report/SKILL.md"
  - "templates/CLAUDE.growth.md"
  - "templates/STRATEGY.template.md"
  - "templates/PROPOSAL.template.md"
  - "AGENTS.md"
  - "README.md"
  - "specs/manifest.json"
  - "specs/60-constraint-safety-fixes.md"
```

Read `specs/COMMON_V4.md` first. Do not edit `MASTER_PLAN.md`; spec 61 replaces it.

## Why

A constraints audit (2026-12-13) found rules that protect the owner but are not enforced, and instructions that teach a wrong method or name a tool that does not exist.

## What

1. **`audithelm_update_finding` requires `proposalId` on the MCP tool.** Remove `.optional()` from `proposalId` in `src/mcp/audithelmTools.js`. A call without it is refused with `invalid_input` before any network call. The CLI `pal-growth audithelm update-finding` stays an owner tool: `--proposal` stays optional there. Rewrite the tool description in at most 50 words: requires `proposalId`; refused unless that proposal is `APPROVED`, names this `findingId` in `AuditHelm Finding`, and the change is status `In progress` and/or a note; owners use the CLI for other changes.
   - Tests: change `test/audithelm.test.js` test "without proposalId the call behaves as before" to assert that the MCP call without `proposalId` is refused with zero `fetch` calls. Add a CLI test: `update-finding` without `--proposal` still works (one call). This is a deliberate rule change, not a weaker assertion.
   - Docs: `seo-rules.md` (tool signature at :26 drops the `?` on `proposalId`; the CLI fallback at :31 says agents always pass `--proposal NNN`); `AGENTS.md` HITL lane 3; README CLI/tool section.
2. **North Star example.** `templates/STRATEGY.template.md:23` source column: replace "`audithelm_striking_distance` + owner" with "`audithelm_triage` clicks + owner", to match the fill rule at :25.
3. **Lighthouse name and severity.** In `templates/CLAUDE.growth.md:11` replace `lighthouse` with `pal_seo_audit`. In README, after "Lighthouse is advisory and never changes the exit code", add: "`growth-execute` gate 5 still fails when a category drops more than 5 points below the baseline."
4. **Approval scope includes `scripts/`.** Add `scripts/` to the site-code list in `templates/CLAUDE.growth.md:29`, in `skills/growth-propose/SKILL.md:12`, and in any other skill or template that lists the site-code folders (search for `fragments/`).
5. **Keyword data sources.** In `templates/CLAUDE.growth.md:13`, keep only `audithelm_keyword_metrics` and `audithelm_keyword_ideas` as sources of keyword difficulty and volume, or `no data`. Web search is not a source of these numbers.
6. **Tool name that does not exist.** Replace every `web-research-mcp` in `skills/` and `templates/` with "live web search" (adjust the grammar). Keep the meaning: it is for live search-result and competitor checks.
7. `templates/CLAUDE.growth.md` must stay at 450 words or fewer.

## Signs of Success

```bash
set -euo pipefail
! rg -q "web-research-mcp" skills templates
! grep -qF 'regex(/^\d{3}$/).optional()' src/mcp/audithelmTools.js
grep -q "scripts/" templates/CLAUDE.growth.md
grep -q "pal_seo_audit" templates/CLAUDE.growth.md
! grep -q "audithelm_striking_distance\` + owner" templates/STRATEGY.template.md
bash scripts/verify.sh
```

Then run the full spec 26 script. It must print `SPEC 26 PASSED`.
