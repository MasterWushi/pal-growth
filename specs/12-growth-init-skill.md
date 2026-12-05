# Spec 12: `growth-init` Onboarding Skill

```yaml
id: "12-growth-init-skill"
status: "pending"
depends_on:
  - "11-propose-run-hygiene"
estimated_steps: 9
target_files:
  - "skills/growth-init/SKILL.md"
```

## Goal

One skill runs the whole first-run onboarding, including keyword research, so the owner types `/growth-init` once. It resumes where a past run stopped. In MLC, onboarding took 4 sessions, and the agent re-derived skills from memory instead of loading them.

---

## Hard Constraints

1. **Load each sub-skill, do not paraphrase it.** Claude Code: use the Skill tool. Other agents (`codex`, `pi`, ...): read `.agents/skills/<name>/SKILL.md` in full before the step.
2. **Never run `growth-execute`.** The skill ends at the proposal index.
3. **Resume, do not redo.** An artifact that exists and is complete is not overwritten. Ask before a refresh.
4. Progress state lives in `.palsync/growth-init.md` (companion state). The only other new file is `.palsync/growth-keywords.json`, which `seo-direction` writes. The resume check for Step 4 reads it, so a rerun of `/growth-init` does not pay for keywords again.
5. Never edit site code. Never call `palsync` sync/server commands from bash.
6. Name check: confirm `growth-init` is not a `palsync`-owned skill name (`rg -n 'growth-init' /home/wushi/Projects/palsync/src`). If it collides, stop and mark the spec blocked.

---

## Skill content (required sections)

Frontmatter: `name: growth-init`, and a `description` that says it runs first-run onboarding (AuditHelm check, product-marketing, brand/design context, competitor dossiers, keyword research + strategy, first proposals) and resumes.

1. **Resume table.** For each step: the artifact that proves it is done, and the check. Steps 1–6 below. Write and update `.palsync/growth-init.md` (step, status, date, notes) after each step.
2. **Step 0 Preflight.**
   - Confirm `pal_*` and `audithelm_*` MCP tools exist. If AuditHelm is not linked, load and run `audithelm-init`.
   - Get the client id with `audithelm_clients`.
   - GSC check: `audithelm_striking_distance` with `{"minImpressions":0,"minPos":0,"maxPos":100}`. If it returns no rows, stop and tell the owner the human step: connect Search Console for this client in the AuditHelm UI, then run `/growth-init` again.
   - Keyword check: confirm `audithelm_keyword_ideas` and `audithelm_keyword_metrics` exist. If not, warn that keyword discovery is limited or rows will be `unvalidated`, and continue. Tell the owner the per-client monthly keyword spend cap (`keywordMetricsMonthlyCapUsd`) before Step 4.
   - If the workspace has no `.git`, warn that changes cannot be rolled back and suggest `git init` plus a first commit. Do not run it.
3. **Step 1 Product marketing.** Load `product-marketing`. It must record services and service areas (needed for keyword research). Human checkpoint: show the facts and ask the owner to confirm pricing, proof, and service areas.
4. **Step 2 Brand and design.** Load `impeccable` and run `init` (or `document` if a design exists). Tell it to read `.agents/product-marketing.md` first and to keep `PRODUCT.md`/`DESIGN.md` to tone, tokens, and patterns. Note: `/impeccable` is one skill; `init`/`document` are arguments.
5. **Step 3 Competitor dossiers.** Load `competitor-profiling` with `web-research-mcp`. Write `.agents/competitors/<slug>.md`, dated.
6. **Step 4 Strategy and keyword research.** Load `seo-direction`. It runs keyword discovery and writes `STRATEGY.md` with the Keyword Universe. Human checkpoint: show the tiers, top clusters, and `Do-Not-Chase`, and ask the owner to confirm.
7. **Step 5 First proposals.** Load `growth-propose` with scope `site-wide`.
8. **Step 6 Hand back.** Show the proposal index with links first. Then list the owner decisions and the human steps: review each proposal, set `- **Status:** APPROVED`, then run `growth-execute` on one proposal. Stop.
9. **`.palsync/seo-context.md`.** If `audithelm-init` left it as a stub, check which `palsync` skills read it (`rg -n 'seo-context' /home/wushi/Projects/palsync` is the spec-time check; in the skill, say "if the file holds placeholders"). If it is read, fill it from `product-marketing.md` and `STRATEGY.md`. Write the result of the check into the spec commit body.

---

## Steps

1. Follow `specs/CHAIN.md` Run protocol steps 1–2. Read `README.md` onboarding, the 3 existing skills, and `specs/AUDITHELM_CONTRACT.md`.
2. Do the constraint 6 name check and the `seo-context` reader check.
3. Write `skills/growth-init/SKILL.md` with every section above. Match the style of the other skills. Keep it under 200 lines.
4. Do not touch the installer, README, or MASTER_PLAN. Specs 13–14 own them.
5. Run Signs of Success, then commit and hand off.

---

## Signs of Success

```bash
set -euo pipefail
f=skills/growth-init/SKILL.md
test -s "$f"
python3 - "$f" <<'PY'
import re, sys
t = open(sys.argv[1], encoding="utf-8").read()
m = re.match(r"^---\n(.*?)\n---\n", t, re.S)
assert m, "no frontmatter"
assert re.search(r"^name:\s*growth-init\s*$", m.group(1), re.M), "bad name"
assert re.search(r"^description:\s*\S+", m.group(1), re.M), "no description"
assert len(t.splitlines()) <= 200, "skill too long"
PY
for s in audithelm-init audithelm_clients audithelm_striking_distance '"minImpressions":0' audithelm_keyword_ideas audithelm_keyword_metrics product-marketing impeccable competitor-profiling seo-direction growth-propose '.palsync/growth-init.md' 'Skill tool' '.agents/skills/' 'APPROVED' 'Search Console' 'service area' 'seo-context'; do
  grep -qF "$s" "$f" || { echo "growth-init missing: $s"; exit 1; }
done
grep -qiE 'never (run|invoke) `?growth-execute' "$f" || { echo "missing growth-execute ban"; exit 1; }
! rg -q 'growth-init' /home/wushi/Projects/palsync/src || { echo "name collides with palsync"; exit 1; }
echo "SPEC 12 PASSED"
```

## Handoff

Follow `specs/CHAIN.md` Handoff. Next: `13-installer-and-deliverables`, file `specs/13-installer-and-deliverables.md`.
