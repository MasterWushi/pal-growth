# Spec 32: Lean Managed Block

```yaml
id: "32-lean-managed-block"
status: "passed"
depends_on:
  - "31-audithelm-findings"
estimated_steps: 5
target_files:
  - "specs/32-lean-managed-block.md"
  - "templates/CLAUDE.growth.md"
  - "templates/STRATEGY.template.md"
  - "skills/seo-direction/SKILL.md"
  - "skills/growth-propose/SKILL.md"
  - "skills/growth-execute/SKILL.md"
  - "skills/growth-measure/SKILL.md"
  - "specs/26-v3-verification.md"
  - "MASTER_PLAN.md"
  - "specs/MASTER_PLAN.md"
  - "specs/manifest.json"
```

## Goal

Cut the managed block that `bin/install.sh` injects into the target `CLAUDE.md`. The block loads on every turn. Its workflow sections repeated the skills. Keep only the rules that must hold outside a skill run, in about 400 words or fewer.

## Hard Constraints

1. Do not change skill behavior, gates, statuses, or names. Do not add shipped files.
2. Before a rule leaves the block, confirm that the enforcing skill or template contains it. If only the block holds it, move it into that file.
3. Keep the `<!-- pal-growth:start -->` and `<!-- pal-growth:end -->` markers and the phrase `Never add analytics`.
4. `MASTER_PLAN.md` and `specs/MASTER_PLAN.md` stay identical. Never replace the `CLAUDE.md` symlink and never run `bin/install.sh` in the repo root.

## Required changes

1. **`templates/CLAUDE.growth.md`:** keep zero-touch `palsync`, no sync from bash, no local rendering, analytics rule, no fabricated data, no `/impeccable live` or `generate`, one context-file list (with the profile file and profile rule), the `APPROVED` gate on site code, and a one-line lifecycle.
2. **Removed from the block (already in a skill):** `Depends on:` gate, 3-attempt cap, backups, lane order, No-Clobber, verification loop, Type and blueprint lists, `Supersedes`, `Reverts`, `Calibration`, production check, due reminder, `Profile confirmedAt` gates (`growth-propose`, `growth-execute`, `growth-measure`, `seo-direction`).
3. **Moved:** the `audithelm_triage` / `audithelm_requirements` limits move from the block into the `AuditHelm Telemetry Limits` note in `templates/STRATEGY.template.md`. The four skills that said "see the block" for AuditHelm limits now point to that note.
4. **`specs/26-v3-verification.md`:** the blueprint-name check reads `skills/growth-propose/SKILL.md` in place of the block; add a block size check (450 words or fewer) and a check that the block names all five skills.
5. **Docs:** update `MASTER_PLAN.md` section 3.5 and copy it to `specs/MASTER_PLAN.md`.

## Signs of Success

Run the spec 26 script (`specs/26-v3-verification.md`). It must print `SPEC 26 PASSED`.

```bash
set -euo pipefail
[ "$(wc -w < templates/CLAUDE.growth.md)" -le 450 ]
grep -q 'pal-growth:start' templates/CLAUDE.growth.md && grep -q 'pal-growth:end' templates/CLAUDE.growth.md
grep -qi 'never add analytics' templates/CLAUDE.growth.md
grep -qF 'reqId' templates/STRATEGY.template.md
cmp -s MASTER_PLAN.md specs/MASTER_PLAN.md
```
