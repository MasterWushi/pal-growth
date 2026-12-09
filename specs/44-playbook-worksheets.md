# Spec 44: Playbook Worksheets Template

```yaml
id: "44-playbook-worksheets"
status: "pending"
depends_on:
  - "43-playbook-checklist"
estimated_steps: 5
target_files:
  - "templates/WORKSHEETS.template.md"
  - "skills/seo-direction/SKILL.md"
  - "skills/growth-propose/SKILL.md"
  - "test/installScript.test.js"
  - "MASTER_PLAN.md"
  - "README.md"
  - "specs/26-v3-verification.md"
```

Read `specs/COMMON_V4.md` first.

## Goal

Ship the working sheets that the playbook asks for in one template file, so that agents fill the same layout for every client.

## Required changes

1. **`templates/WORKSHEETS.template.md`:** one `##` section per sheet, each with a short purpose line, the gate IDs it serves, and an empty table. Sheets: account register (G0.8), crawler decision record (G1.2), brand facts sheet (G2.5), schema matrix (G2.6), page brief (G4.11; point to `.palsync/growth-briefs/` from spec 40, do not duplicate it), tool register (G6.6), update rule and response targets (G6.4, G6.8), citation audit, review procedure, service area, integration brief, comparison brief, facet log, discontinued-URL log, E-E-A-T checklist, syndication log, link-vetting log, and disavow log (playbook Appendix B.4). Take the columns from the playbook appendices. Do not add a sheet that the playbook does not name.
2. **Filled copies:** a skill copies only the section it needs to `.palsync/growth-worksheets/<sheet-slug>.md` when it first fills that sheet. It never copies the full template.
3. **Skill pointers:** `seo-direction` loads the account register, crawler decision record, brand facts sheet, and schema matrix. `growth-propose` loads the sheet for the scope (links: link-vetting log and disavow log; local: citation audit and service area). One line per skill. Keep each `SKILL.md` near its current size.
4. **No account secrets:** the account register records the account, the two owners, and where the credential lives. It never records a password or a key.
5. **`README.md`, `MASTER_PLAN.md`, `test/installScript.test.js`, spec 26:** add the new template to `TMPLS` and `.palsync/growth-worksheets/` to the docs. Change the template count in spec 26 section 1 from 6 to 7.

## Signs of Success

```bash
set -euo pipefail
test -f templates/WORKSHEETS.template.md
for s in "Account register" "Schema matrix" "Disavow log" "Syndication log"; do grep -qi "## $s" templates/WORKSHEETS.template.md; done
grep -qiE "never (record|write).*(password|key)" templates/WORKSHEETS.template.md
for f in skills/seo-direction/SKILL.md skills/growth-propose/SKILL.md README.md; do grep -q "growth-worksheets" "$f"; done
grep -q "ls templates | wc -l)\" -eq 7" specs/26-v3-verification.md
grep -q "WORKSHEETS.template.md" specs/26-v3-verification.md
npm test
```

Then run the full spec 26 script. It must print `SPEC 26 PASSED`.
