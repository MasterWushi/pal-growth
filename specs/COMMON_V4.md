> Superseded by spec 61: rule 1's palsync-skill note and rule 7 are superseded (pal-growth owns the SEO skills; product rules live in `PURPOSE.md`, not a master plan file).

# Common Rules for Specs 35-42 (v4)

Every spec from 35 to 42 obeys these rules. Read this file before you start a spec.

## Common Hard Constraints (all specs 35-42)

1. Zero changes to `palsync`. Do not depend on palsync `seo-*` skills in new steps: they are only in `.claude/skills`, so Codex and pi agents do not see them. Call the `audithelm_*` MCP tools directly.
2. Keep pal-growth generic. Client sessions are evidence only. Do not write a client name, brand, competitor, or ICP into a shipped file.
3. Keep every field label that a tool or skill reads exactly as it is (`Status`, `Rejected Reason`, `Depends on`, `Scoped Files`, `AuditHelm Finding`, `Supersedes`, `Reverts`, `Type`). Add new labels only where a spec names them.
4. Keep the analytics rule unchanged. Never add analytics or tracking tags. Never install or reference `ab-testing` or `conversion-tracking`.
5. Numbers from web research (KD bands, impression cutoffs, impression-share cutoffs) are heuristics. Write them as "default" values that the skill may change with a reason. Never present them as Google rules.
6. Keep each `SKILL.md` near its current size. Put rare branches and long procedures in an existing template as a reference section ("reference for `<skill>`; not part of a proposal/`STRATEGY.md`"), the same way as spec 33. Do not add shipped files unless the spec says so.
7. Edit `MASTER_PLAN.md` only (`specs/MASTER_PLAN.md` is a symlink). Keep the managed block (`templates/CLAUDE.growth.md`) at 450 words or fewer. Update `README.md` per `AGENTS.md` Doc Sync. Never run `bin/install.sh` in the repo root.
8. Each spec ends when its Signs of Success pass and the spec 26 script prints `SPEC 26 PASSED`. Commit as `feat(spec-NN): <summary>`.
