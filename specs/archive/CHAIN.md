# Spec Chain v2 (Specs 04–15)

This runbook drives specs `04` to `15`. Each spec runs in its own fresh T3 Code thread. When a spec passes, its thread starts the next spec in a new thread and stops.

Read this file, `AGENTS.md`, `specs/manifest.json`, and your spec before you change anything.

---

## Why v2 exists (evidence)

`pal-growth` was installed in `/home/wushi/PalBuilder/Major-League-Coatings` (MLC) on 2026-12-04. Four sessions used it (`~/.claude/projects/-home-wushi-PalBuilder-Major-League-Coatings/*.jsonl`). The owner asked for these changes:

1. **Onboarding skill.** The 7 README onboarding steps were manual and took several sessions. The agent re-derived `seo-direction` and `growth-propose` from memory instead of loading them (only `product-marketing` was loaded with the Skill tool). → new `growth-init` skill.
2. **Keyword research in setup and sprints.** `seo-direction` only qualifies existing GSC queries. MLC had almost no GSC data, so the agent improvised relevance scores with no volume. The owner wants to find the best keywords for each site. AuditHelm ships `audithelm_keyword_metrics` (volume + KD for a supplied list) and, per `specs/AUDITHELM_KEYWORD_IDEAS_BRIEF.md`, `audithelm_keyword_ideas` (new ideas with volume from seeds, a site, competitor rankings, and competitor gaps). → keyword discovery in `seo-direction` from both tools.
3. **Proposals bundle two issues.** MLC proposals: 001 "One H1 and a canonical tag on every page", 002 "Fix the contact-page email in meta and add legal-page descriptions", 003 "Home page: remove duplicate H1s and add Utah County local signals". Cause: `growth-propose` Step 4 says "one atomic issue, page, or template per proposal", and the `tier1-page-optimize` type bundles all work on a page. 001 and 003 also both fix the home H1s. → one problem, one reviewer decision per proposal.
4. **Other session findings:**
   - Skills name AuditHelm API actions (`queryPages`, `getCrawlPages`). Agents only see MCP tools (`audithelm_striking_distance`, `audithelm_triage`, `audithelm_crawl_pages`, `audithelm_page_facts`, `audithelm_dataforseo`).
   - `audithelm_striking_distance` with default bounds (`minImpressions:100, minPos:8, maxPos:20`) returned "No Search Console data is stored for this client". With `{"minImpressions":0,"minPos":0,"maxPos":100}` it returned 50 rows. The 50-row cap source is unconfirmed.
   - `templates/PROPOSAL.template.md:3` renders as `Status: Status: DRAFT`.
   - Stage 1 visual/CRO checks were skipped with "Not assessed" and no reason.
   - The agent asked "which email is correct?" before it showed the proposals. The owner had to ask to see them first.
   - The agent renamed the fixed `STRATEGY.md` backlog heading to fit unvalidated items.
   - Rule "Assume no GA4" conflicts with MLC `pages/google-analytics.html`.
   - README gaps: no clone-install-cleanup command, no "git before install" warning, `/impeccable` is one menu entry with sub-command arguments, `.palsync/seo-context.md` stub is never filled.

---

## Run protocol (every spec)

1. Run `git status --short`. Uncommitted changes you did not make belong to the owner. Do not revert, stage, or commit them unless your spec says so.
2. Read `specs/manifest.json`. The spec before yours must have `"status": "passed"`. If not, stop and report. Do not start the next spec. If your own spec is `blocked`, the owner started it again on purpose: reset it to `"status": "pending"` and `"attempts": 0` in the manifest and the spec YAML, then run it.
3. Do the spec steps. Edit only the spec's `target_files`, plus `specs/manifest.json` and your spec file for status.
4. Run the spec's **Signs of Success** script from the repo root. On failure, fix and rerun. Increment `attempts` in the manifest for each run that fails. Stop after `retry_limit` (3) failed runs.
5. **Pass:** set `status: "passed"` in the spec YAML and the manifest, and set `attempts`. Stage only the spec's files and commit `feat(spec-NN): <summary>` with the trailer `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Then do the **Handoff**.
6. **Blocked:** set `status: "blocked"` in the spec YAML and the manifest. Commit only those two files as `chore(spec-NN): mark blocked`. Do **not** start the next spec. Reply with the exact error and what the owner must do.

## Handoff (start the next spec)

After the pass commit, and only then:

1. Load the tool: `ToolSearch` with query `select:mcp__t3-code__t3_thread_launch`.
2. Call `mcp__t3-code__t3_thread_launch` with:
   - `title`: `pal-growth spec <NEXT_ID>`
   - `clientRequestId`: `pal-growth-spec-<NEXT_ID>` (reuse it on retry so only one thread starts)
   - `workspaceStrategy`: `{"type": "root"}` (same checkout; the next spec needs your local commit)
   - `message`: the text below, with `<NEXT_ID>` and `<NEXT_FILE>` filled in.
   - Omit `projectId`, `modelSelection`, and modes so the new thread inherits yours.
3. Reply with the new thread `link`, your commit SHA, and a 3-line summary. Stop. Do not wait for or read the new thread.

Handoff message:

```text
Execute pal-growth spec <NEXT_ID>.

The owner asked that each passing spec start the next spec in a new T3 thread. That is your authorization to call t3_thread_launch at handoff.

Read specs/CHAIN.md first and follow its Run protocol and Handoff exactly. Then read AGENTS.md, specs/manifest.json, and <NEXT_FILE>. Work only in this checkout on the current branch. Do not push.
```

If the launch fails, retry once with the same `clientRequestId`. If it fails again, reply with the exact error and the handoff message so the owner can start it by hand.

## Guardrails

- Never run `bin/install.sh` in this repo root. Use a `mktemp -d` sandbox.
- Never write to the MLC workspace or any other target workspace. Read it only for evidence.
- Never edit `palsync` or the AuditHelm pal source.
- Never push, publish, or change external systems. Calls to `audithelm_keyword_metrics` and `audithelm_keyword_ideas` cost money: make them only where a spec allows it.
- Keep `MASTER_PLAN.md` and `specs/MASTER_PLAN.md` identical (`cmp`).
- `AGENTS.md` (`CLAUDE.md` symlink) edits are allowed only where a spec lists `AGENTS.md` in `target_files`.
