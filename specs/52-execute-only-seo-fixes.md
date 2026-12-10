# Spec 52: Run seo-fix and seo-autofix Only From growth-execute; Allow Scoped audithelm_update_finding

```yaml
id: "52-execute-only-seo-fixes"
status: "passed"
depends_on:
  - "51-playbook-seo-trim"
estimated_steps: 6
target_files:
  - "skills/seo-fix/SKILL.md"
  - "skills/seo-autofix/SKILL.md"
  - "skills/seo-verify/SKILL.md"
  - "skills/growth-execute/SKILL.md"
  - "skills/growth-propose/SKILL.md"
  - "skills/seo-direction/SKILL.md"
  - "skills/audithelm-init/SKILL.md"
  - "skills/palbuilder-seo/references/seo-rules.md"
  - "skills/palbuilder-seo/references/seo-autofix-classes.md"
  - "templates/STRATEGY.template.md"
  - "templates/PROPOSAL.template.md"
  - "templates/CLAUDE.growth.md"
  - "test/seoSkills.test.js"
  - "MASTER_PLAN.md"
  - "AGENTS.md"
  - "README.md"
  - "specs/manifest.json"
  - "specs/52-execute-only-seo-fixes.md"
```

Read `specs/COMMON_V4.md` first.

## Goal

`seo-fix` and `seo-autofix` run only from `growth-execute` for one APPROVED proposal's Pass A and `Scoped Files`; a direct `/seo-fix` or `/seo-autofix` call edits nothing and pushes nothing. Inside `growth-execute` only, `audithelm_update_finding` is allowed for the finding ids named in `- **AuditHelm Finding:**` (`In progress` plus notes only). `growth-propose` keeps its ban.

## Required changes

1. **Entry gate** at the top of `skills/seo-fix/SKILL.md` and `skills/seo-autofix/SKILL.md`, plus matching frontmatter `description` text: run only when `growth-execute` invokes the skill for one proposal whose `**Status:**` is `APPROVED` (proposal id given); scope is that proposal's Pass A and `Scoped Files` only. Any other call makes no edits and no push and tells the owner to run `/growth-propose`, approve, then `/growth-execute`. Inside that scope, AUTO-class fixes still apply without per-diff approval; remove site-wide autonomous-run wording.
2. **One push, one owner:** `growth-execute` owns the backup, Step 2 gates, 3-attempt cap, the single test-instance `pal_push`, and `SHIPPED_TEST` status. The sub-skills edit and run their checks, then return. `seo-autofix` Lighthouse rounds return edits to `growth-execute` to re-push; its HUMAN items outside the APPROVED scope go to `/growth-propose`, never applied directly.
3. **Scoped AuditHelm writes:** `templates/PROPOSAL.template.md` no longer bans `audithelm_update_finding` outright; it bans it in `growth-propose` and allows it inside `growth-execute` only for ids named in `- **AuditHelm Finding:**`, `In progress` plus notes only, never `Dismissed`/`Resolved`. Apply the same scope rule in `seo-fix`, `seo-autofix`, and `seo-verify` (outside `growth-execute`, `seo-verify` reports the note text instead of writing). Change note prefixes `palsync: fix in progress` / `palsync autofix:` to `pal-growth: ...`.
4. **Callers and docs:** `seo-direction`, `STRATEGY.template.md` Tier 3 (APPROVED `tech-seo`/`template-update` via `growth-execute`), `audithelm-init` next commands, `growth-propose` routing wording (via `growth-execute`; ban kept), `growth-execute`, `PROPOSAL.template.md` Pass A, `seo-rules.md` Rule 1, `seo-autofix-classes.md`, `CLAUDE.growth.md` (450 words or fewer), `README.md`, `MASTER_PLAN.md`, and `AGENTS.md` HITL lane 3 plus 3-level scaling.
5. **Tests:** add spec 52 tests in `test/seoSkills.test.js` for the entry gate and no-edit/no-push fallback, the `pal-growth:` note prefixes, the template scope (and no outright ban on the banned line), and the kept `growth-propose` ban. Keep every existing needle at the same strength.

## Signs of Success

```bash
set -euo pipefail
grep -q "no edits and no push" skills/seo-fix/SKILL.md
grep -q "no edits and no push" skills/seo-autofix/SKILL.md
grep -q "inside \`growth-execute\` only" templates/PROPOSAL.template.md
grep -q "Never call \`audithelm_update_finding\`" skills/growth-propose/SKILL.md
bash -n bin/install.sh && test -x bin/install.sh
npm test
```

Then run the full spec 26 script. It must print `SPEC 26 PASSED`.
