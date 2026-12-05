# Spec 20: Context Hygiene

```yaml
id: "20-context-hygiene"
status: "pending"
depends_on:
  - "19-seo-direction-realign"
estimated_steps: 7
target_files:
  - "skills/seo-direction/SKILL.md"
  - "skills/growth-propose/SKILL.md"
  - "templates/CLAUDE.growth.md"
```

## Goal

Long runs keep their rules and their accuracy. Bulk data goes to files, not into the context. Progress is saved after each step. Repeated rule text is removed. Fixes `specs/EVIDENCE_V3.md` A.5.

## Hard Constraints

1. Follow `specs/CHAIN.md` Run protocol and Guardrails.
2. Do not remove a rule. Move it to one place and point to it.
3. Instructions must work for every agent `palsync` supports. Subagents are optional ("if your agent supports subagents").
4. Both skills stay under 200 lines.

## Required changes

1. **One home for the AuditHelm limits.** `templates/CLAUDE.growth.md` (the managed block, always loaded) keeps the full AuditHelm paragraph (replace "full query list" with "at most 25 top queries, 25 top pages, and 100 query/page pairs per period; not a full list"), the **Analytics rule**, and the **Business profile rule** (canonical texts). Each skill replaces its copy with one line: "AuditHelm limits, analytics rule, and profile rule: see the `pal-growth` block in `CLAUDE.md`." Keep skill-specific rules (for example `growth-propose` never calls paid keyword tools).
2. **Bulk data to files (`seo-direction`).** Save raw tool output to `.palsync/growth-data/<YYYY-MM-DD>/<tool>.json` (CLI fallback: `palsync audithelm <command> --json > file`). Read only summaries: counts, top rows, and filtered rows (`jq` or a short script). Never paste a full crawl or a full idea set into the reply. `.palsync/growth-data/` is companion state; tell the owner it can be git-ignored.
3. **Checkpoints (`seo-direction`).** After each of Steps 3–7, write that step's section to `STRATEGY.md` (or a draft `STRATEGY.draft.md`, then rename at Step 8). On a re-run in the same session or after a context reset, resume from the last written section.
4. **One URL at a time (`growth-propose`).** For each scoped URL: capture, critique, write the finding to `proposals/.work/<url-slug>.md`, then drop the screenshots from the working set before the next URL. If the agent supports subagents, run one subagent per URL and give it only: the URL, the matching playbook section, the relevant STRATEGY rows, and the output path.
5. **Load external skills on demand (`growth-propose`).** Load `cro` and `impeccable` only for proposal types that need a visual or CRO finding. Read only the reference files the chosen mode needs.
6. **Re-read rules before writing (`growth-propose`).** Before each proposal file, re-read `STRATEGY.md -> Do-Not-Chase` and the Step 4 atomicity rule.

## Steps

1. Run the Run protocol steps 1–2. Read the 3 target files.
2. Make the changes.
3. Run Signs of Success. Commit `feat(spec-20): keep bulk data and repeated rules out of context`. Do the Handoff.

## Signs of Success

```bash
set -euo pipefail
n=$(grep -lF 'On-demand search volume and keyword difficulty' skills/*/SKILL.md templates/*.md | wc -l)
[ "$n" -le 2 ] || { echo "AuditHelm paragraph still in $n files"; exit 1; }
grep -qF 'On-demand search volume and keyword difficulty' templates/CLAUDE.growth.md || { echo "block lost the paragraph"; exit 1; }
grep -qF 'growth-profile.json' templates/CLAUDE.growth.md || { echo "block lacks profile rule"; exit 1; }
grep -qiE 'never add analytics' templates/CLAUDE.growth.md || { echo "block lacks analytics rule"; exit 1; }
! grep -qF 'full query list' templates/CLAUDE.growth.md || { echo "old GSC wording"; exit 1; }
for f in skills/seo-direction/SKILL.md skills/growth-propose/SKILL.md; do
  [ "$(wc -l < "$f")" -le 200 ] || { echo "$f too long"; exit 1; }
  grep -qF 'pal-growth` block in `CLAUDE.md`' "$f" || { echo "$f lacks pointer"; exit 1; }
done
for s in '.palsync/growth-data/' 'jq' 'STRATEGY.draft.md'; do grep -qF "$s" skills/seo-direction/SKILL.md || { echo "seo-direction missing $s"; exit 1; }; done
for s in 'proposals/.work/' 'subagent' 'Do-Not-Chase'; do grep -qF "$s" skills/growth-propose/SKILL.md || { echo "growth-propose missing $s"; exit 1; }; done
echo "SPEC 20 PASSED"
```

## Handoff

Follow `specs/CHAIN.md` Handoff. Next: `21-propose-realign`, file `specs/21-propose-realign.md`.
