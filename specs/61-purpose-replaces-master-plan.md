# Spec 61: PURPOSE.md Replaces MASTER_PLAN.md

```yaml
id: "61-purpose-replaces-master-plan"
status: "pending"
depends_on:
  - "60-constraint-safety-fixes"
estimated_steps: 7
target_files:
  - "PURPOSE.md"
  - "MASTER_PLAN.md"
  - "specs/MASTER_PLAN.md"
  - "AGENTS.md"
  - "specs/26-v3-verification.md"
  - "specs/COMMON_V4.md"
  - "specs/27-first-party-analytics.md"
  - "specs/manifest.json"
  - "test/docSync.test.js"
  - "specs/61-purpose-replaces-master-plan.md"
```

Read `specs/COMMON_V4.md` first. Its rule 7 (edit `MASTER_PLAN.md` only) is superseded by this spec.

## Why

`MASTER_PLAN.md` (~9,800 words) mixes a build plan, a file tree, a prose copy of every skill (§3), and the product rules (§1). §3 drifts from the skills, and AGENTS.md lets the stale plan win over a current skill. The repo, the skills, `scripts/verify.sh`, and Git history already hold the plan, the tree, and the history. Only the mission and the hard constraints need a home, because code cannot show what is forbidden.

## What

1. **Create `PURPOSE.md`** (not shipped; at most 1,200 words) with these headings:
   - `## Mission`: what pal-growth is for and its North Star (from `MASTER_PLAN.md` "North Star" and AGENTS.md "Purpose").
   - `## Audience`: owners of PalBuilder sites and the agents that work in their workspaces; pal-growth developers.
   - `## Non-Goals`: what pal-growth never does (no palsync edits, no analytics tags, no local rendering, no fabricated data, no publish without owner approval).
   - `## Hard Constraints`: the rules from `MASTER_PLAN.md` §1, written as short rules. Apply these corrections while you move them: pal-growth owns the SEO skills (not palsync); the approval scope includes `scripts/`; the `pal_seo_audit` tool is advisory and `growth-execute` gate 5 fails on a drop of more than 5 points; keyword difficulty and volume come only from `audithelm_keyword_metrics`/`audithelm_keyword_ideas`; a first-party analytics source is used only after its contract is recorded and the owner configured it; the full lifecycle for both proposal kinds.
   - `## Workspace Context Files`: a compact table of the target-workspace files from §1 and what each may hold.
2. **Check before you delete.** Read §2, §3, and §4 of `MASTER_PLAN.md`. For each rule there, confirm that a skill, template, README, `scripts/verify.sh`, or spec 26 holds it. Move a rule that has no other home into the right skill or template (not into `PURPOSE.md` unless it is a product-wide constraint). In your report, list each moved rule and each section that you dropped as history or duplicate.
3. **Delete `MASTER_PLAN.md` and the symlink `specs/MASTER_PLAN.md`.**
4. **AGENTS.md:** `PURPOSE.md` is the source of truth for product rules; when AGENTS.md and `PURPOSE.md` disagree on a product rule, `PURPOSE.md` wins. Replace "Product Rules (summary)" with at most 3 lines that point to `PURPOSE.md` and `templates/CLAUDE.growth.md`. Keep the Hard Limits. Replace every other `MASTER_PLAN.md` mention (Repo Layout, Doc Sync, Spec Workflow, Authoring). The Doc Sync env-var sentence points to the README list instead of copying names.
5. **Parked specs.** In AGENTS.md Spec Workflow, add status `parked`: the spec waits on outside input, is not in `execution_order`, and its file stays in `specs/`. Set spec 27 to `parked` with a `parked_reason` in the manifest and its YAML header, and move its file from `specs/archive/` to `specs/27-first-party-analytics.md` (update the manifest `file`). In `specs/manifest.json`, replace `"master_plan"` with `"purpose": "PURPOSE.md"`.
6. **Spec 26 script.** Replace each `MASTER_PLAN.md` check in `specs/26-v3-verification.md` with an equal check on the file that now holds the content (for example "north star" in `PURPOSE.md`; `## Content Brief` and the scope names in the skill or template that owns them; `landscape-YYYY-MM-DD` in its owning skill). Remove the `cmp` symlink check. The script also fails today at `AGENTS.md lacks landscape-YYYY-MM-DD` because commit 994fd35 restructured AGENTS.md: move each AGENTS.md content check that AGENTS.md no longer holds to the file that holds that content now. Do not drop a check without an equal replacement. The script must print `SPEC 26 PASSED` at the end of this spec.
7. **`specs/COMMON_V4.md`:** add one line at the top: rule 1's palsync-skill note and rule 7 are superseded by spec 61 (pal-growth owns the SEO skills; product rules live in `PURPOSE.md`).
8. **Test `test/docSync.test.js`:** `PURPOSE.md` exists, has the five headings, and is at most 1,200 words; README names every `skills/*` directory and every `templates/*` file; README names every `PAL_GROWTH_*` env var that `bin/install.sh` reads, except the internal `PAL_GROWTH_MCP_*`; no file outside `specs/` and `node_modules/` mentions `MASTER_PLAN`.

## Signs of Success

```bash
set -euo pipefail
test -f PURPOSE.md && ! test -e MASTER_PLAN.md && ! test -e specs/MASTER_PLAN.md
! rg -q MASTER_PLAN AGENTS.md README.md skills templates bin src test
grep -q '"purpose": "PURPOSE.md"' specs/manifest.json
bash scripts/verify.sh
```

Then run the full spec 26 script. It must print `SPEC 26 PASSED`.
