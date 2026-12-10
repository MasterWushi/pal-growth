# Spec 51: Trim SEO References and Merge seo-triage/seo-striking into growth-propose

```yaml
id: "51-playbook-seo-trim"
status: "passed"
depends_on:
  - "50-seo-migrate"
estimated_steps: 6
target_files:
  - "skills/palbuilder-seo/SKILL.md"
  - "skills/palbuilder-seo/references/loading-speed.md"
  - "skills/palbuilder-seo/references/images.md"
  - "skills/palbuilder-seo/references/international-local.md"
  - "skills/palbuilder-seo/references/structured-data.md"
  - "skills/palbuilder-seo/references/crawler-files.md"
  - "skills/seo-geo/SKILL.md"
  - "skills/growth-propose/SKILL.md"
  - "skills/seo-direction/SKILL.md"
  - "skills/growth-init/SKILL.md"
  - "skills/audithelm-init/SKILL.md"
  - "skills/palbuilder-seo/references/seo-rules.md"
  - "templates/STRATEGY.template.md"
  - "bin/install.sh"
  - "test/seoSkills.test.js"
  - "test/installScript.test.js"
  - "MASTER_PLAN.md"
  - "AGENTS.md"
  - "README.md"
  - "specs/26-v3-verification.md"
  - "specs/manifest.json"
  - "specs/51-playbook-seo-trim.md"
```

Read `specs/COMMON_V4.md` first.

## Goal

Align the SEO skills with the playbook-focused direction (`PLAYBOOKS.md` + `CHECKLIST.template.md` + `WORKSHEETS.template.md` + `growth-*` skills). Remove duplicate generic SEO material and merge `seo-triage` and `seo-striking` into `growth-propose`. No test loads the deleted reference files.

## Required changes

1. **Delete** `skills/palbuilder-seo/references/audit-workflow.md`, `technical.md`, `content-eeat.md`, `geo-ai-search.md`. Do not carry over the geo "measure without APIs" block (it conflicts with the AuditHelm AI panel). `seo-geo` already has the AI crawler table.
2. **Trim** `loading-speed.md` (drop the analytics mention; field-data Core Web Vitals verdicts stay in `seo-rules.md`; keep PalBuilder head patterns), `images.md` (PalBuilder facts plus checklist G1.21/G4.10 pointer), `international-local.md` (scope check + NAP; point to `PLAYBOOKS.md` `## local-service` and checklist G1.18 / N-I1), and `structured-data.md` (`@type`-per-page table + PalBuilder head specifics; point to `BLUEPRINTS.md` and worksheet G2.6). In `crawler-files.md` keep Patterns A/B and drop the llms.txt bonus lines (`seo-geo` covers llms.txt); keep the file name (`src/core/seoLocal.js` comments point to it).
3. **Trim `skills/palbuilder-seo/SKILL.md`:** router rows for deleted files point to the checklist / `growth-propose` / `seo-geo`; the heading/JSON-LD/loading/uniqueness sections become short pointers. Keep the PalBuilder substrate and traps. Do not touch `seo-rules.md` or `seo-autofix-classes.md` content beyond fixing links to deleted files.
4. **Merge:** move the unique `seo-triage` and `seo-striking` procedure into `skills/growth-propose/SKILL.md` (Step 3.1 in-skill audit: parallel triage/striking/dataforseo, `groupedByPage` cannibalization, technical pass, content pass, ranked top-5 by `upsideClicks`; positions 8–20). Output stays `DRAFT` proposals — never a separate report, never site edits. `growth-propose` keeps its profile gate and its "never call `audithelm_update_finding`" rule. Keep `seo-geo` as a sub-step. Delete `skills/seo-triage/` and `skills/seo-striking/`.
5. **Update every reference** to the two skills (`seo-direction`, `growth-init`, `audithelm-init`, `seo-rules.md`, `STRATEGY.template.md`, `bin/install.sh`, `README.md`, `MASTER_PLAN.md`, `AGENTS.md`, `specs/26-v3-verification.md`). Leave `specs/archive/` and passed historical specs unchanged.
6. **Installer:** remove the two names from the shipped list. On re-install, remove `.agents/skills/seo-triage` / `seo-striking` and their `.claude/skills/` symlinks only when they are pal-growth installs (real `.agents` dir + `.claude` symlink to it); never remove palsync-owned copies. Keep the `seo-fix` palsync collision check.
7. **Tests:** move each assertion that checked `seo-triage`/`seo-striking` behavior to `growth-propose/SKILL.md` in `test/seoSkills.test.js`; remove the names from the `SEO_SKILLS` list and from `test/installScript.test.js`. Add an install test that the two retired skills are not installed and pal-growth copies are removed on re-install (palsync-shaped copies survive). Never delete a test or weaken an assertion.

## Signs of Success

```bash
set -euo pipefail
test ! -d skills/seo-triage && test ! -d skills/seo-striking
for f in audit-workflow.md technical.md content-eeat.md geo-ai-search.md; do test ! -f "skills/palbuilder-seo/references/$f"; done
grep -q "Audit (merged triage" skills/growth-propose/SKILL.md
grep -q "never a separate report" skills/growth-propose/SKILL.md
! grep -q "analytics" skills/palbuilder-seo/references/loading-speed.md
bash -n bin/install.sh && test -x bin/install.sh
npm test
```

Then run the full spec 26 script. It must print `SPEC 26 PASSED`.
