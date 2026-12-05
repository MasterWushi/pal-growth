# Spec 34: Repo Cleanup

```yaml
id: "34-repo-cleanup"
status: "passed"
depends_on:
  - "33-skill-progressive-disclosure"
estimated_steps: 6
target_files:
  - "specs/34-repo-cleanup.md"
  - "MASTER_PLAN.md"
  - "specs/MASTER_PLAN.md"
  - "specs/archive/"
  - "specs/manifest.json"
  - "specs/26-v3-verification.md"
  - "AGENTS.md"
  - "README.md"
```

## Goal

Make the repo easier to read. This spec has no runtime effect on target workspaces.

## Hard Constraints

1. Do not change `bin/install.sh`, any `SKILL.md`, or any template (no word changes). Do not add shipped files.
2. Never run `bin/install.sh` in the repo root. Never replace the `CLAUDE.md` symlink.
3. Edit `AGENTS.md` only where a path or fact changes. Do not rewrite it for size.
4. The spec 26 script must print `SPEC 26 PASSED` after every change.

## Required changes

1. **One MASTER_PLAN.** Make `specs/MASTER_PLAN.md` a relative symlink to `../MASTER_PLAN.md`. Update the "identical copies, change both" wording in `AGENTS.md` and in the spec 26 script comments or checks if any.
2. **Archive.** Move specs 01-31 and the runbooks and evidence (`CHAIN.md`, `CHAIN_V3.md`, `EVIDENCE_V3.md`, `AUDITHELM_CONTRACT.md`, `AUDITHELM_KEYWORD_IDEAS_BRIEF.md`) into `specs/archive/` with `git mv`. Keep `specs/manifest.json`, `specs/26-v3-verification.md` (the verification script, still run by hand), and specs 32-34 in `specs/`. Update every path that referenced a moved file: `specs/manifest.json` (`file`, `chain_runbook`, deliverables), the spec 26 script (`specs/EVIDENCE_V3.md`), `AGENTS.md`, `README.md`, `MASTER_PLAN.md`, and `skills/seo-direction/SKILL.md` or templates ONLY IF they name a moved file. If a shipped skill or template names a moved file, do not edit it: leave that file in `specs/` and move nothing else that it names. If spec 26 must also move, update `AGENTS.md` to the new path. If this gets messy, skip the move and report why.
3. **README.** Shorten `README.md`. Keep every item that `AGENTS.md` Doc Sync requires: each installed skill, each template, the env vars `PAL_GROWTH_PROVIDERS` and `PAL_GROWTH_DIR`, the onboarding steps, and the sprint steps. Remove repetition and over-detail. Keep the facts that the spec 26 script greps in `README.md` (`growth-profile.json`) and keep Mermaid diagrams valid.

## Signs of Success

```bash
set -euo pipefail
test -L specs/MASTER_PLAN.md && cmp -s MASTER_PLAN.md specs/MASTER_PLAN.md
python3 -c "import json,os; m=json.load(open('specs/manifest.json')); assert all(os.path.exists(s['file']) for s in m['specs'])"
```

Also run the spec 26 script (path as updated). It must print `SPEC 26 PASSED`.
