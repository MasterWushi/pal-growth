# Spec 13: Installer, Deliverable List, and Verification Script

```yaml
id: "13-installer-and-deliverables"
status: "pending"
depends_on:
  - "12-growth-init-skill"
estimated_steps: 8
target_files:
  - "bin/install.sh"
  - "specs/03-installer-readme-and-verification.md"
  - "MASTER_PLAN.md"
  - "specs/MASTER_PLAN.md"
  - "AGENTS.md"
```

## Goal

Ship `growth-init` as the 10th deliverable: install it, count it, and verify it. Add a no-git warning to the installer.

---

## Hard Constraints

1. `bin/install.sh` stays portable: `set -euo pipefail`, Linux + macOS, `perl -0777` instead of GNU-only `sed -i`, mode `0755`.
2. Never run `bin/install.sh` in this repo root. Use a `mktemp -d` sandbox.
3. The installer stays idempotent (2 runs give the same result).
4. In `specs/03-...md`, change only the Signs of Success script. Keep its `status: "passed"`.

---

## Steps

1. Follow `specs/CHAIN.md` Run protocol steps 1–2.
2. `bin/install.sh`:
   - Add `growth-init` to the skill loop (`for skill in seo-direction growth-propose growth-execute` near line 97).
   - Replace the printed onboarding steps (near line 142) with: "Next: restart your agent session, then run `/growth-init`." Keep a one-line pointer to the README for manual steps.
   - If the target has no `.git`, print a warning with the exact words `cannot be rolled back` and the advice `git init && git add -A && git commit -m baseline`. Warn only; do not stop.
3. `specs/03-...md` script: 10 deliverable files, 4 skills in the frontmatter loop and the sandbox loop.
4. `MASTER_PLAN.md`: add section `3.x skills/growth-init/SKILL.md` (summary of spec 12), update the repo structure tree, the deliverable count, and section 3.1 (installer). `cp MASTER_PLAN.md specs/MASTER_PLAN.md`.
5. `AGENTS.md`: "exactly 9 files" → "exactly 10 files", add `growth-init` to the skills list, and "the 3 custom skills" → "the 4 custom skills".
6. Run the updated spec 03 script from the repo root (needs network + `npx`).
7. Run Signs of Success.
8. Commit and hand off.

---

## Signs of Success

```bash
set -euo pipefail
bash -n bin/install.sh
test -x bin/install.sh
grep -qF 'growth-init' bin/install.sh
grep -qF "cannot be rolled back" bin/install.sh || { echo "no-git warning missing"; exit 1; }
grep -qF 'skills/growth-init/SKILL.md' specs/03-installer-readme-and-verification.md
grep -qF 'exactly 10 files' AGENTS.md || { echo "AGENTS.md count not updated"; exit 1; }
grep -qF 'growth-init' MASTER_PLAN.md
cmp -s MASTER_PLAN.md specs/MASTER_PLAN.md || { echo "MASTER_PLAN copies differ"; exit 1; }
# Run the full updated spec 03 verification (2-pass sandbox install)
awk '/^## Signs of Success/{f=1} f&&/^```bash/{c=1;next} c&&/^```/{exit} c' specs/03-installer-readme-and-verification.md > /tmp/pal-growth-spec03.sh
grep -qF 'growth-init' /tmp/pal-growth-spec03.sh
bash /tmp/pal-growth-spec03.sh | tail -n 5
# No-git warning appears in a fresh sandbox
SB="$(mktemp -d)"; trap 'rm -rf "$SB"' EXIT
OUT="$(cd "$SB" && bash "$OLDPWD/bin/install.sh" 2>&1)"
grep -qF "cannot be rolled back" <<<"$OUT" || { echo "no-git warning not printed"; exit 1; }
test -f "$SB/.agents/skills/growth-init/SKILL.md"
test -L "$SB/.claude/skills/growth-init"
echo "SPEC 13 PASSED"
```

## Handoff

Follow `specs/CHAIN.md` Handoff. Next: `14-readme-v2`, file `specs/14-readme-v2.md`.
