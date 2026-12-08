# Spec 42: Extra Skills, Git Setup, and Competitor Landscape Location

```yaml
id: "42-installs-and-setup"
status: "pending"
depends_on:
  - "41-seo-scopes"
estimated_steps: 6
target_files:
  - "bin/install.sh"
  - "skills/growth-init/SKILL.md"
  - "skills/growth-propose/SKILL.md"
  - "templates/CLAUDE.growth.md"
  - "MASTER_PLAN.md"
  - "AGENTS.md"
  - "README.md"
  - "specs/26-v3-verification.md"
```

Read `specs/COMMON_V4.md` first.

## Goal

Install four more `coreyhaines31/marketingskills` skills that help the SEO scopes. Make `growth-init` set up git. Give the competitor landscape report one fixed location.

## Required changes

1. **`bin/install.sh`:** add `content-strategy`, `link-building`, `directory-submissions`, and `free-tools` to the cherry-picked list (6 -> 10). Before you add them, read each upstream `SKILL.md` and its references. If a file names GA4, analytics or tracking setup, `ab-testing`, or `conversion-tracking`, prune those lines or files after install, the same way as `impeccable`. If a skill does not exist upstream, skip it and report it. Do not install `ai-seo`, `seo-audit`, `schema`, or `programmatic-seo` (they overlap palsync).
2. **`growth-propose`:** load `link-building` and `directory-submissions` only for the `links` scope, `content-strategy` only for hub and new-page planning, and `free-tools` only for a free-tool `new-page`. palsync and pal-growth rules win when they conflict.
3. **`growth-init`:** when the workspace is not a git repo, ask the owner once to run `git init` with a first commit (the skill does not run it unasked). When it is a git repo, check that `.palsync/growth-data/` and `.palsync/growth-runs/` are in `.gitignore` and that `proposals/` and `STRATEGY.md` are tracked. Report the result.
4. **Competitor landscape:** the cross-competitor report goes to `.agents/competitors/landscape-YYYY-MM-DD.md`. Per-competitor dossiers stay at `.agents/competitors/<slug>.md`. Add this to the context list in the managed block (stay at 450 words or fewer) and to `MASTER_PLAN.md` and `AGENTS.md` context boundaries. Also add the new workspace state from earlier specs: `.palsync/growth-ignored-findings.json` (spec 37), `.palsync/growth-briefs/` (spec 40), and `.palsync/growth-data/gsc-<date>.json` snapshots (spec 39).
5. **`AGENTS.md`, `MASTER_PLAN.md`, `README.md`:** update the installed skill list (6 -> 10 marketingskills skills).
6. **`specs/26-v3-verification.md`:** check the four new skills in the sandbox install and check that no installed marketingskills file names `ab-testing` or `conversion-tracking`.

## Signs of Success

```bash
set -euo pipefail
bash -n bin/install.sh && test -x bin/install.sh
for s in content-strategy link-building directory-submissions free-tools; do grep -q "$s" bin/install.sh; grep -q "$s" README.md; done
grep -q "landscape-YYYY-MM-DD" templates/CLAUDE.growth.md
grep -q "git init" skills/growth-init/SKILL.md
[ "$(wc -w < templates/CLAUDE.growth.md)" -le 450 ]
```

Then run the full spec 26 script. It must print `SPEC 26 PASSED`.
