# Spec 43: Playbook Checklist Tracker

```yaml
id: "43-playbook-checklist"
status: "pending"
depends_on:
  - "42-installs-and-setup"
estimated_steps: 7
target_files:
  - "templates/CHECKLIST.template.md"
  - "skills/growth-init/SKILL.md"
  - "skills/seo-direction/SKILL.md"
  - "skills/growth-measure/SKILL.md"
  - "skills/seo-verify/SKILL.md"
  - "test/checklist.test.js"
  - "test/installScript.test.js"
  - "templates/CLAUDE.growth.md"
  - "MASTER_PLAN.md"
  - "AGENTS.md"
  - "README.md"
  - "specs/26-v3-verification.md"
```

Read `specs/COMMON_V4.md` first.

## Goal

Give each workspace one file that records the state of every item in Part 5 of the SEO playbook (Phase A gates, Phase B and C cycles, Appendix A niche items). This file gives the playbook "perfect" test a source of truth.

## Required changes

1. **`templates/CHECKLIST.template.md`:** one table per Part 5 section with these columns: `ID | Item | Status | Evidence | Date`. `Status` is `open`, `done`, or `N/A`. `N/A` needs a reason in `Evidence`. Copy the IDs and the item titles from Part 5 of `seo-playbook/SEO-Playbook-Official.md` (140 items today: `G0.1`-`G6.9`, `M*`, `Q*`, and the Appendix A `N-*` items). Mark G6.2 and G6.3 "after month 3". This template is the shipped source of truth for the IDs, because `seo-playbook/` is not in git.
2. **One-time ID check (not in `npm test`):** before you commit, compare the template IDs with `grep -oE '^- \[ \] \*\*[A-Z][A-Z0-9.-]*' seo-playbook/SEO-Playbook-Official.md`. The two sets must be equal. Record the count and the date in the commit body.
3. **`test/checklist.test.js`:** the template IDs are unique, match `^(G[0-6]\.[0-9]+|M[0-9]+|Q[0-9]+|N-[A-Z]+[0-9]+)$`, and the `G` IDs run `G0.1`-`G6.9` with no gap per stage. Freeze the total count in the test.
4. **`growth-init`:** copy the template to `.palsync/growth-checklist.md` when the file is missing. Keep only the Appendix A section for the profile business type (plus A.7 for multi-language or multi-region sites). Never overwrite an existing file.
5. **Who ticks what:** a skill sets `done` only when the item's "Done when" test has evidence (a tool result, a file path, or an owner answer), and it writes the evidence and the date. `seo-direction` ticks Stage 0 and Stage 3 items. `seo-verify` ticks Stage 1 items that a check proves. `growth-measure` ticks `M*` and `Q*` cycles and resets a cycle to `open` when its period is over. Owner-only items (accounts, sign-off) stay `open` until the owner confirms. No skill ticks an item from inspection alone.
6. **Context list:** add `.palsync/growth-checklist.md` to the managed block, `MASTER_PLAN.md`, and `AGENTS.md` context boundaries. Stay at 450 words or fewer in the managed block; shorten another line if needed.
7. **`README.md`, `MASTER_PLAN.md`, `test/installScript.test.js`, spec 26:** add the new template to `TMPLS`, and change the template count in spec 26 section 1 from 5 to 6.

## Signs of Success

```bash
set -euo pipefail
test -f templates/CHECKLIST.template.md
for id in G0.1 G1.21 G2.8 G3.9 G4.15 G5.8 G6.9 M7 Q3; do grep -q "| $id |" templates/CHECKLIST.template.md; done
for f in skills/growth-init/SKILL.md templates/CLAUDE.growth.md README.md MASTER_PLAN.md AGENTS.md; do grep -q "growth-checklist.md" "$f"; done
grep -q "ls templates | wc -l)\" -eq 6" specs/26-v3-verification.md
grep -q "CHECKLIST.template.md" specs/26-v3-verification.md
[ "$(wc -w < templates/CLAUDE.growth.md)" -le 450 ]
npm test
```

Then run the full spec 26 script. It must print `SPEC 26 PASSED`.
