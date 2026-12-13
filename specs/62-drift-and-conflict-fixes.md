# Spec 62: Drift and Conflict Fixes

```yaml
id: "62-drift-and-conflict-fixes"
status: "pending"
depends_on:
  - "61-purpose-replaces-master-plan"
estimated_steps: 7
target_files:
  - "package.json"
  - "package-lock.json"
  - "src/mcp/server.js"
  - "skills/palbuilder-seo/references/seo-rules.md"
  - "skills/palbuilder-seo/references/seo-autofix-classes.md"
  - "skills/seo-fix/SKILL.md"
  - "skills/seo-autofix/SKILL.md"
  - "skills/seo-migrate/SKILL.md"
  - "skills/growth-propose/SKILL.md"
  - "skills/growth-execute/SKILL.md"
  - "skills/growth-measure/SKILL.md"
  - "templates/PLAYBOOKS.md"
  - "templates/STRATEGY.template.md"
  - "templates/PROPOSAL.template.md"
  - "README.md"
  - "test/docSync.test.js"
  - "specs/manifest.json"
  - "specs/62-drift-and-conflict-fixes.md"
```

Read `specs/COMMON_V4.md` first (rule 7 superseded by spec 61; product rules are in `PURPOSE.md`).

## What

1. **Tool inventory.** `seo-rules.md` tool list and CLI fallback list name every tool in `src/mcp/audithelmTools.js` (add `audithelm_reports`, `audithelm_search_console`, `audithelm_gsc_daily`, `audithelm_index_status`, `audithelm_ai_visibility`, `audithelm_backlinks`). `src/mcp/server.js` `SERVER_INSTRUCTIONS` and README's first paragraph also name `pal_seo_reach` and `pal_seo_depth`. Add a test: every `audithelm_*` tool name in `audithelmTools.js` appears in `seo-rules.md`.
2. **No pointers to unshipped files.** Shipped files (`skills/`, `templates/`) must not mention `specs/`, `EVIDENCE_V3`, or a spec number such as "spec-29" or "spec 35". Rewrite in plain words (for example "proposals in the old format without `Goal Metric`"). Keep source URLs that are already inline. Add a test for this.
3. **palsync pin.** Update `package.json` palsync to the full commit SHA that starts with `ed0489e` (the installed `palsync --version` is `0.30.0 (ed0489e)`). Find it with `git ls-remote https://github.com/contractpal/palsync.git` or the GitHub API; if you cannot resolve it, stop this item, keep the old pin, and report the exact error. Run `npm install`. Confirm the deep-required modules listed in AGENTS.md "Palsync Boundary" still load (`npm test`). Add a test: `node_modules/palsync/bundled-context/skills/seo-fix` does not exist.
4. **Conflict fixes:**
   - `growth-propose`: the scope count matches the list ("11 scopes" vs 12 items). Replace "Step 5.3" (in `growth-propose` and `PROPOSAL.template.md`) with the real step name.
   - Striking-distance bounds: where `growth-propose` uses the default bounds, add one clause that says why it differs from `seo-direction`/`growth-init` (wide bounds there, default bounds for the merged audit).
   - `OWNER_DONE`: one writer. The owner sets it; skills only tell the owner how. Make `growth-execute`, `growth-propose`, and `growth-measure` say the same.
   - Cannibalization: `STRATEGY.template.md` uses one label set; map the table labels to the reference order (merge + redirect, differentiate, canonical, noindex).
   - `seo-fix` JSON-LD scope matches `seo-autofix-classes.md` (or the class list is widened with a reason); pick the stricter one unless a test needs the wider one.
   - `seo-autofix` Lighthouse loop: state that `growth-execute` owns each push and each rerun; `seo-autofix` only returns fixes.
   - Recheck consent: one consent point for `audithelm_recheck`, stated in `seo-rules.md`; `seo-autofix` points to it.
5. Keep every existing test needle at the same strength. If a needle pins text you must change, change the needle to the new text in the same commit and list it in your report.

## Signs of Success

```bash
set -euo pipefail
! rg -q "EVIDENCE_V3|specs/" skills templates
! test -d node_modules/palsync/bundled-context/skills/seo-fix
grep -q "pal_seo_depth" src/mcp/server.js
bash scripts/verify.sh
```

Then run the full spec 26 script. It must print `SPEC 26 PASSED`.
