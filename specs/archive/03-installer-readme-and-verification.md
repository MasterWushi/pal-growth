# Spec 03: Idempotent Installer, README & End-to-End Verification

```yaml
id: "03-installer-readme-and-verification"
status: "passed"
depends_on:
  - "01-templates-and-blueprints"
  - "02-growth-skills"
estimated_steps: 15
target_files:
  - "bin/install.sh"
  - "README.md"
```

## Goal

Build the executable, idempotent installer `bin/install.sh` (verifying real upstream CLI flags locally), document installation and workflow usage in `README.md`, and execute the full Section 4 verification suite including a 2-pass sandbox smoke test.

---

## Hard Constraints

1. **Verified CLI Flags Only:** Before finalizing `bin/install.sh`, run `npx --yes impeccable --help` (and install subcommand help) and `npx --yes skills add --help` on this machine to confirm exact non-interactive flags. Adjust flags if upstream syntax differs from `--scope project --providers` or `--skill <name> -y`.
2. **Portable Shell (`0755`, `set -euo pipefail`):** Must work on both Linux and macOS (avoid GNU-only `sed -i` without backup handling; use `perl -0777` with `$ENV{GROWTH_BLOCK}` for `CLAUDE.md` replacement so `/` and `&` never break).
3. **Zero Unwanted Upstream Skills:**
   - Prune `impeccable` in both `.claude/skills/impeccable` and `.agents/skills/impeccable`: remove `references/live*.md`, `references/generate*.md`, `references/craft*.md`, `references/*native*.md`, and strip `live`/`generate`/`craft` lines from `routing.md`.
   - Cherry-pick **only** these 6 skills from `coreyhaines31/marketingskills`: `product-marketing`, `cro`, `copywriting`, `copy-editing`, `competitor-profiling`, `competitors`. Never install `ab-testing` or `conversion-tracking`.
4. **Exact 9-File Repo Deliverable:** Confirm the final repository contains the exact 9 deliverable files specified in `specs/MASTER_PLAN.md` Section 2 (plus `AGENTS.md`, `MASTER_PLAN.md`, and `specs/`).

---

## Step-by-Step Execution Plan (15 Steps)

1. Read `AGENTS.md` and `specs/MASTER_PLAN.md` (Sections 2, 3.1, 3.9, 4).
2. Run `npx --yes impeccable --help` and check `impeccable` install subcommand help to record exact non-interactive CLI flags.
3. Run `npx --yes skills add --help` to record exact non-interactive CLI flags for `coreyhaines31/marketingskills`.
4. Verify `skills/{seo-direction,growth-propose,growth-execute}/SKILL.md` and all 4 files in `templates/` exist and are readable.
5. Write `bin/install.sh` (`#!/usr/bin/env bash`, `set -euo pipefail`):
   - Auto-detect `GROWTH_REPO` from the script's own resolved directory (overridable via `PAL_GROWTH_DIR`).
   - Default `PROVIDERS="${PAL_GROWTH_PROVIDERS:-claude,codex,pi}"`.
   - Validate `$GROWTH_REPO/skills` and `$GROWTH_REPO/templates` exist (exit `1` with clear message if missing).
   - Install/update `impeccable` project-scoped using verified CLI flags.
   - Prune `live*.md`, `generate*.md`, `craft*.md`, `*native*.md` and sanitize `routing.md` portably in both `.claude/skills/impeccable` and `.agents/skills/impeccable` (if present).
   - Cherry-pick the 6 `coreyhaines31/marketingskills` skills using verified `npx --yes skills add` flags.
   - `mkdir -p .agents/skills .claude/skills proposals` and install the 3 `pal-growth` skills into `.agents/skills/<name>` with `.claude/skills/<name>` symlinks pointing to `../../.agents/skills/<name>`.
   - Copy `$GROWTH_REPO/templates/*` into `.agents/growth-templates/`.
   - Idempotently inject/update `CLAUDE.md` between `<!-- pal-growth:start -->` and `<!-- pal-growth:end -->` using `perl -0777` and `$ENV{GROWTH_BLOCK}`.
   - Print the 7-step first-run onboarding order on completion.
6. Run `chmod 0755 bin/install.sh` and `bash -n bin/install.sh`.
7. Create a temporary sandbox directory (`SANDBOX=$(mktemp -d)`) and run `bash /home/wushi/Projects/pal-growth/bin/install.sh` inside it (Run 1).
8. Inspect the sandbox directory tree, symlinks, `CLAUDE.md`, `.agents/growth-templates/`, and pruned `impeccable` directories; fix `bin/install.sh` if any CLI flag or edge case failed.
9. Run `bash /home/wushi/Projects/pal-growth/bin/install.sh` a second time inside the same `$SANDBOX` (Run 2) to verify full idempotency (and test updating `CLAUDE.md` when markers already exist).
10. Verify all sandbox assertions (single `<!-- pal-growth:start -->` marker, resolving symlinks, all 4 templates, `proposals/`, 6 marketingskills, no forbidden `impeccable` reference files).
11. Clean up `$SANDBOX` (`rm -rf "$SANDBOX"`).
12. Write `README.md` documenting:
    - What gets installed (pruned `impeccable`, 6 `marketingskills`, 3 `pal-growth` skills, 4 templates, `CLAUDE.md` managed block, `proposals/`).
    - How to run `bin/install.sh` (explicitly noting it is the only supported update path).
    - Environment variables (`PAL_GROWTH_PROVIDERS`, `PAL_GROWTH_DIR`).
    - The 7-step first-run onboarding order.
    - The 5-step recurring sprint loop.
13. Run the complete Section 4 Verification Suite across all 9 deliverable files (`test -f`, `test -x bin/install.sh`, `bash -n bin/install.sh`, YAML frontmatter validation).
14. Run a final clean 2-pass sandbox smoke test after any last edits to `bin/install.sh` or `README.md` (max **3** test-fix attempts; if still failing on attempt 3, set `"status": "blocked"` in `specs/manifest.json` and stop with the exact error) and remove the temp directory.
15. Once the verification script exits `0`, update `specs/manifest.json` (`"status": "passed"`, `"attempts": <n>`) and `specs/03-installer-readme-and-verification.md` (`status: "passed"`), then commit Spec 03's deliverables and spec status (`git add bin/ README.md specs/manifest.json specs/03-installer-readme-and-verification.md && git commit -m "feat(spec-03): add idempotent installer, README, and verified smoke test"`).

---

## Signs of Success

All 9 deliverable files exist, `bin/install.sh` passes syntax and 2-run sandbox idempotency tests, and the verification script below exits `0`:

```bash
set -euo pipefail

REPO_ROOT="$(pwd)"

# 1. Exact 10 deliverable files & executable bit
for f in \
  README.md \
  bin/install.sh \
  skills/seo-direction/SKILL.md \
  skills/growth-propose/SKILL.md \
  skills/growth-execute/SKILL.md \
  skills/growth-init/SKILL.md \
  templates/CLAUDE.growth.md \
  templates/STRATEGY.template.md \
  templates/PROPOSAL.template.md \
  templates/BLUEPRINTS.md; do
  test -s "$f" || { echo "MISSING or EMPTY: $f"; exit 1; }
done
test -x bin/install.sh

# 2. Shell syntax check
bash -n bin/install.sh

# 3. YAML frontmatter check on all 4 skills
for skill in seo-direction growth-propose growth-execute growth-init; do
  python3 - "skills/$skill/SKILL.md" "$skill" <<'PY'
import sys, re
path, expected = sys.argv[1], sys.argv[2]
text = open(path, encoding="utf-8").read()
m = re.match(r"^---\n(.*?)\n---\n", text, re.S)
assert m and re.search(rf"^name:\s*{re.escape(expected)}\s*$", m.group(1), re.M)
assert re.search(r"^description:\s*\S+", m.group(1), re.M)
PY
done

# 4. README coverage check
for pat in 'PAL_GROWTH_PROVIDERS' 'PAL_GROWTH_DIR' 'install.sh' 'update' 'onboarding' 'sprint'; do
  grep -qi "$pat" README.md || { echo "README missing: $pat"; exit 1; }
done

# 5. Two-pass idempotency & sandbox smoke test
SANDBOX="$(mktemp -d)"
trap 'rm -rf "$SANDBOX"' EXIT

(cd "$SANDBOX" && bash "$REPO_ROOT/bin/install.sh")
(cd "$SANDBOX" && bash "$REPO_ROOT/bin/install.sh")

for skill in seo-direction growth-propose growth-execute growth-init; do
  test -f "$SANDBOX/.agents/skills/$skill/SKILL.md"
  test -L "$SANDBOX/.claude/skills/$skill"
  test -f "$SANDBOX/.claude/skills/$skill/SKILL.md"
done

for tmpl in CLAUDE.growth.md STRATEGY.template.md PROPOSAL.template.md BLUEPRINTS.md; do
  test -f "$SANDBOX/.agents/growth-templates/$tmpl"
done

test -d "$SANDBOX/proposals"
test "$(grep -c '<!-- pal-growth:start -->' "$SANDBOX/CLAUDE.md")" -eq 1
test "$(grep -c '<!-- pal-growth:end -->' "$SANDBOX/CLAUDE.md")" -eq 1

# Verify impeccable and all 6 marketingskills actually installed (no silent upstream failure)
(test -f "$SANDBOX/.agents/skills/impeccable/SKILL.md" || test -f "$SANDBOX/.claude/skills/impeccable/SKILL.md") \
  || { echo "impeccable failed to install"; exit 1; }

for ms in product-marketing cro copywriting copy-editing competitor-profiling competitors; do
  (test -f "$SANDBOX/.agents/skills/$ms/SKILL.md" || test -f "$SANDBOX/.claude/skills/$ms/SKILL.md") \
    || { echo "marketingskill missing: $ms"; exit 1; }
done

for base in "$SANDBOX/.claude/skills/impeccable/references" "$SANDBOX/.agents/skills/impeccable/references"; do
  if [ -d "$base" ]; then
    ! find "$base" -maxdepth 1 -type f \( -name 'live*.md' -o -name 'generate*.md' -o -name 'craft*.md' -o -name '*native*.md' \) | grep -q .
    if [ -f "$base/../routing.md" ]; then
      ! grep -qiE '\b(live|generate|craft)\b' "$base/../routing.md" \
        || { echo "Unpruned routing.md reference in $base/../routing.md"; exit 1; }
    fi
  fi
done

echo "SPEC 03 PASSED"
```
