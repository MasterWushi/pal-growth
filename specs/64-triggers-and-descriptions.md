# Spec 64: Scoped Stops, Skill Triggers, and Short Tool Descriptions

```yaml
id: "64-triggers-and-descriptions"
status: "pending"
depends_on:
  - "63-one-home-per-rule"
estimated_steps: 5
target_files:
  - "skills/*/SKILL.md"
  - "templates/BLUEPRINTS.md"
  - "templates/CLAUDE.growth.md"
  - "src/mcp/audithelmTools.js"
  - "src/mcp/growthTools.js"
  - "src/mcp/seoTools.js"
  - "src/mcp/server.js"
  - "README.md"
  - "test/seoSkills.test.js"
  - "test/docSync.test.js"
  - "specs/manifest.json"
  - "specs/64-triggers-and-descriptions.md"
```

Read `specs/COMMON_V4.md` first (rule 7 superseded by spec 61).

## Why

Unscoped "HARD STOP" text makes agents stop more work than needed. Broad skill descriptions match the same request, so agents pick the wrong skill. Long tool descriptions load into every session.

## What

1. **Scope every hard stop.** Each `HARD STOP`, `STOP immediately`, or `MUST … STOP` says what stops: the whole run, or only one proposal type or step. Use the model at `growth-propose` ("stop before keyword-targeted proposals … Other types can continue"). Targets: `growth-execute`, `growth-propose`, `seo-direction` (including the `< 60/100` Do-Not-Chase rule: say it applies to keyword targeting only), `BLUEPRINTS.md`. Do not remove any stop that protects the owner (approval, test instance, backup, cost, analytics).
2. **Skill descriptions.** Each `SKILL.md` frontmatter `description` follows: "<what it does>. Use when <owner request or calling skill>. Not for <neighbour> (use <skill>)." At most 60 words. Priority: `palbuilder-seo` (Pal markup syntax for SEO tags only; not audits, not AI-search readiness), `seo-geo`, `growth-init`, `growth-propose`, `growth-measure`, `seo-verify`, `audithelm-init`, `growth-execute`. Use `growth-report` and `growth-export` as the model.
3. **Tool descriptions.** Each MCP tool description is at most 60 words: what it returns, when to call it, and the one rule the caller must know. Move edge cases (date parsing, legacy array shapes, fallback details) to the README tool section and, when an agent needs them, to the skill that calls the tool. `SERVER_INSTRUCTIONS` in `server.js` names the tool families and does not repeat per-tool text.
4. **Precedence line** in `templates/CLAUDE.growth.md`: "Where this block and palsync's block disagree (for example `ui-replicate`), this block wins." If at least 6 words remain under the 450-word cap after that, add the visual-check widths `1440px`, `768px`, `390px`.
5. **Tests:** every `SKILL.md` description has "Use when" and at most 60 words; every MCP tool description is at most 60 words; the precedence line exists; the managed block is at most 450 words. Keep every other needle at the same strength.
6. Do not run the paid eval harness. Report that the owner may run `eval/run.sh` to check skill choice.

## Signs of Success

```bash
set -euo pipefail
grep -q "this block wins" templates/CLAUDE.growth.md
bash scripts/verify.sh
```

Then run the full spec 26 script. It must print `SPEC 26 PASSED`.
