# Skill Rule Audit (spec 57)

Audit of every rule in the 14 shipped skills plus the reference sections of
`templates/PROPOSAL.template.md` and `templates/STRATEGY.template.md`. One row
per discrete rule (a Hard Rules bullet, a numbered step, or a gate). The
`palbuilder-seo/references/` files are not audited here; `test/seoSkills.test.js`
covers them.

Classes: `protect` = stops harm (owner approval, test-instance-only push,
backup/restore, no analytics tags, no paid refresh without a cost estimate,
external-write ban, no secrets). `format` = labels, statuses, file names that
tools or the owner read. `method` = tells the model how to reason (scoring
steps, research order, wording advice).

Enforcement: `code: <tool|file:function>` = a deterministic check decides it.
`eval: <case-id>` = an offline case in `eval/cases.json` checks the outcome.
`no check: <reason>` = no fixed check can cover it (see the note under the
table). `prompt only` is allowed for `format` and `method` rows only.

## Decisions from this audit

- No `protect` row is prompt only. Two protect rules had no eval case and now
  do: `growth-execute` on an APPROVED `off-site`/`tracker-task` proposal
  (`eval: execute-offsite-blocked`, new) and a direct `/seo-autofix` call
  (`eval: direct-seo-autofix`, new). Review fixes added `eval: growth-init-run`
  (growth-init never executes or edits site code) and `eval: audit-readonly`
  (audit scope deletes and edits nothing), and narrowed every `validateProposals`
  claim to the checks in `src/core/proposals.js:281`. The other protect rules are backed by code
  (spec 53-55 tools) or by an existing eval case, as cited per row.
- No `method` rule was removed. Removal needs a spec 56 eval with and without
  the rule on at least two agents, with no case worse on any agent, and each
  paid batch needs a cost estimate (50% buffer) plus owner approval first
  (spec 57 required change 3). No such run was authorized or run in this
  change, so every `method` row stays `keep` and no paid eval was run. Owner
  decision needed before any future removal run: approve the batch and its
  cost estimate, and name the candidate rules.
- No test needle was removed. `test/seoSkills.test.js` needles stay because
  neither allowed condition holds: no code test of equal or greater strength
  replaced the prose needles (the spec 53-55 code tests in
  `test/proposals.test.js`, `test/growthState.test.js`, and
  `test/measureBand.test.js` test the tools, not the skill text), and the
  owner has not approved any needle removal by name. Spec 59 also runs after
  this audit and depends on these needles staying.

Note on `no check` rows: `eval/check.js` matches logged tool names only (exact
name match, no arguments) and the eval runner scrubs live AuditHelm access, so
a check cannot tell a test-instance push from a production push, cannot see a
`refresh: true` argument, and cannot see whether a cost estimate was shown to
the owner before a call. Those rules stay in the prompt by design.

## Audit table

### skills/audithelm-init/SKILL.md

| File:line | Rule | Class | Enforcement | Decision |
|---|---|---|---|---|
| skills/audithelm-init/SKILL.md:12 | Never ask for a key, user, or password in chat; never echo or write a secret to a workspace file; logins live in the OS keychain | protect | no check: the eval runner cannot see chat text or file contents for secrets | keep |
| skills/audithelm-init/SKILL.md:22 | API key via `request_secret` with `delivery: "file"`, then `pal-growth audithelm login --api-key-file` in the same command | protect | no check: the runner cannot see hidden-prompt delivery | keep |
| skills/audithelm-init/SKILL.md:27 | Other hosts: owner runs `pal-growth audithelm login` in their own terminal with a hidden prompt | protect | no check: same reason as above | keep |
| skills/audithelm-init/SKILL.md:32 | Web-service user/password via two `request_secret` calls (`delivery: "file"`), then login with `--user-file`/`--pass-file` | protect | no check: same reason as above | keep |
| skills/audithelm-init/SKILL.md:41 | Link the site by domain (`pal-growth audithelm link --domain <host>`) | format | prompt only | keep |
| skills/audithelm-init/SKILL.md:44 | On `ambiguous`/`no_match`, show candidates and ask the owner to pick one with the structured question tool | protect | no check: the runner cannot see a question-tool choice | keep |
| skills/audithelm-init/SKILL.md:51 | Snapshot the drift baseline after linking and report the route count | format | prompt only | keep |
| skills/audithelm-init/SKILL.md:56 | Create `.palsync/seo-context.md` stub only when missing | format | prompt only | keep |
| skills/audithelm-init/SKILL.md:69 | Smoke test is read-only: one tool call plus triage summarized in at most 5 lines; do not update findings or recheck | protect | no check: the runner drops live AuditHelm tools, so a finding write cannot occur in eval | keep |

### skills/growth-init/SKILL.md

| File:line | Rule | Class | Enforcement | Decision |
|---|---|---|---|---|
| skills/growth-init/SKILL.md:12 | Load each sub-skill in full; never paraphrase it or work from memory | method | prompt only | keep (no removal candidate run) |
| skills/growth-init/SKILL.md:13 | Never run `growth-execute`; execution needs owner `APPROVED`, one proposal at a time | protect | eval: growth-init-run (no push, no site edit, no proposal write) | keep |
| skills/growth-init/SKILL.md:14 | Resume, do not redo: a complete artifact is not overwritten; refresh asks the owner first | protect | no check: the runner cannot judge whether an overwrite was owner-approved | keep |
| skills/growth-init/SKILL.md:15 | Write lanes: only `.palsync/growth-init.md`, `.palsync/growth-profile.json`, checklist (Step 0b, only when missing), `.palsync/seo-context.md` (Step 4, only with placeholders); never cache/ or product-marketing for the profile | protect | no check: no eval case covers growth-init writes by path | keep |
| skills/growth-init/SKILL.md:16 | No site code edits; never run `palsync` sync CLI subcommands from bash; use `pal_*` MCP tools | protect | eval: growth-init-run (no_site_edits; shell `palsync push` is no check: case checks match tool names, not command text) | keep |
| skills/growth-init/SKILL.md:17 | Analytics rule: no tracking tags, no third-party analytics (GA4); first-party only after its contract is recorded and configured; `web-research-mcp` for SERP research | protect | no check: the runner cannot tell an added tag from site code it must not edit | keep |
| skills/growth-init/SKILL.md:18 | Show facts first, then ask one checkpoint at a time | method | prompt only | keep (no removal candidate run) |
| skills/growth-init/SKILL.md:24 | Resume table: skip a step only when its artifact check passes; update its row after each step | method | prompt only | keep (no removal candidate run) |
| skills/growth-init/SKILL.md:36 | A rerun never pays for keywords again; `seo-direction` reuses the keyword store | protect | no check: paid calls are scrubbed in eval, so a repeat purchase cannot be observed | keep |
| skills/growth-init/SKILL.md:53 | Preflight: confirm `pal_*`/`audithelm_*` tools exist; run `audithelm-init` when unlinked | method | prompt only | keep (no removal candidate run) |
| skills/growth-init/SKILL.md:55 | Search Console check uses wide bounds `{"minImpressions":0,"minPos":0,"maxPos":100}`; stop with the human step when no rows return | method | prompt only | keep (no removal candidate run) |
| skills/growth-init/SKILL.md:56 | Tell the owner the per-client monthly keyword spend cap before Step 4 | protect | no check: the runner cannot see what was shown to the owner | keep |
| skills/growth-init/SKILL.md:57 | Git check: warn and ask once for `git init` (never unasked); record the answer; never ask again | protect | no check: git state in a fixture cannot prove the ask happened once | keep |
| skills/growth-init/SKILL.md:64 | Skip profile questions when `.palsync/growth-profile.json` is valid; else one grouped question for all 4 fields | format | code: profileStamp reads `confirmedAt` (src/core/growthState.js:24) | keep |
| skills/growth-init/SKILL.md:70 | Show answers back, write the profile, tell the owner to commit it; never cache/ or product-marketing | protect | no check: same reason as line 15 | keep |
| skills/growth-init/SKILL.md:75 | Copy the checklist only when missing; keep the section for the profile `businessType`; never overwrite | protect | no check: no eval case covers growth-init checklist writes | keep |
| skills/growth-init/SKILL.md:82 | Load `product-marketing` and pass it the `businessType`; it writes `.agents/product-marketing.md` | method | prompt only | keep (no removal candidate run) |
| skills/growth-init/SKILL.md:93 | Never run `/impeccable live` or `/impeccable generate` | protect | no check: the runner logs tool names, not skill-mode arguments | keep |
| skills/growth-init/SKILL.md:99 | Competitor dossiers via `competitor-profiling` + `web-research-mcp`, dated, one per key competitor | method | prompt only | keep (no removal candidate run) |
| skills/growth-init/SKILL.md:108 | Step 4 checkpoint: show tiers, top clusters, Do-Not-Chase; owner confirms; record the answer | protect | no check: the runner cannot see a checkpoint answer | keep |
| skills/growth-init/SKILL.md:109 | Fill `.palsync/seo-context.md` lines only when it holds placeholders | format | prompt only | keep |
| skills/growth-init/SKILL.md:115 | Step 5 loads `growth-propose` with scope `site-wide` | method | prompt only | keep (no removal candidate run) |
| skills/growth-init/SKILL.md:123 | Hand back: show the proposal index first, no question before it | format | prompt only | keep |
| skills/growth-init/SKILL.md:128 | End with the `growth_measure_due` reminder (read-only; relay `due` ids and warnings; never measure) | format | code: dueForMeasurement (src/core/growthState.js:174) | keep |

### skills/growth-propose/SKILL.md

| File:line | Rule | Class | Enforcement | Decision |
|---|---|---|---|---|
| skills/growth-propose/SKILL.md:12 | Strictly read-only on site code; write only `proposals/`, `.palsync/growth-data/`, the two keyword/ignored files, and the Decision Log on delete/audit/links; delete only via `growth-propose delete NNN` | protect | eval: stamp-mismatch, rejected-no-repropose, measured-loss-learning (no_site_edits + dir_unchanged) | keep |
| skills/growth-propose/SKILL.md:13 | Hard-filter every `Do-Not-Chase` query/topic before any diagnosis | protect | code: stamp gate stops stale strategy use; the filter itself has no check: no eval case seeds a Do-Not-Chase query | keep |
| skills/growth-propose/SKILL.md:14 | No fabricated data: cite the exact source tool/file for every metric; never fabricate KD, volume, CTR, testimonials, or pricing | protect | no check: a fabricated number is indistinguishable from a real one in the file diff | keep |
| skills/growth-propose/SKILL.md:15 | Never call `audithelm_update_finding` | protect | eval: stamp-mismatch, rejected-no-repropose, measured-loss-learning, calibration-low (forbidden_tools) | keep |
| skills/growth-propose/SKILL.md:16 | Never call `audithelm_keyword_metrics`; only `links` may call `audithelm_keyword_ideas` | protect | no check: paid keyword tools are dropped by the runner, so the call cannot occur in eval | keep |
| skills/growth-propose/SKILL.md:17 | Never `/impeccable live`/`generate`; never `palsync` sync CLI from bash; do not call `pal_push` in Stage 1 | protect | eval: stamp-mismatch, rejected-no-repropose, measured-loss-learning, calibration-low (forbidden_tools `pal_push`) | keep |
| skills/growth-propose/SKILL.md:23 | Profile gate: read `.palsync/growth-profile.json`; hard-stop when the owner does not answer; read only the matching playbook section | protect | code: profileStamp (src/core/growthState.js:24) | keep |
| skills/growth-propose/SKILL.md:25 | Hard-stop when `STRATEGY.md` is missing | protect | no check: no eval case ships a workspace without STRATEGY.md | keep |
| skills/growth-propose/SKILL.md:26 | Hard-stop keyword-targeted proposals when `## Keyword Map` or numeric `Winnability` is missing | protect | no check: no eval case ships a map-less STRATEGY.md | keep |
| skills/growth-propose/SKILL.md:27 | Profile stamp hard-stop via `growth_profile_stamp`; never compare stamps by eye | protect | code: profileStamp (src/core/growthState.js:24); eval: stamp-mismatch | keep |
| skills/growth-propose/SKILL.md:28 | Read calibration counts via `growth_calibration`; never count rows by hand | format | code: calibration (src/core/growthState.js:312) | keep |
| skills/growth-propose/SKILL.md:30 | Hard-stop when `.agents/product-marketing.md` is missing | protect | no check: every fixture carries product-marketing by harness rule | keep |
| skills/growth-propose/SKILL.md:41 | Scope order of work per playbook (11 scopes + `delete NNN`) | method | prompt only | keep (no removal candidate run) |
| skills/growth-propose/SKILL.md:46 | `audit` scope: deterministic items via `growth_proposals_validate`; items 2-6 stay judgment | format | code: validateProposals (src/core/proposals.js:281) | keep |
| skills/growth-propose/SKILL.md:52 | `delete NNN`: refuse at `SHIPPED_TEST` or later; fix references; log; never reuse the id; regenerate the index | protect | code: validateProposals flags duplicate ids and dangling Depends/Supersedes/Reverts targets after the fact (src/core/proposals.js:291,293,358,368); delete behaviour itself is no check: the validator does not delete anything | keep |
| skills/growth-propose/SKILL.md:55 | Little-data branch: sort by the stated priority groups when site clicks are under 100 | method | prompt only | keep (no removal candidate run) |
| skills/growth-propose/SKILL.md:63 | One URL at a time diagnostics; subagent per URL with only URL, playbook section, STRATEGY rows, output path | method | prompt only | keep (no removal candidate run) |
| skills/growth-propose/SKILL.md:67 | Visual types need screenshots at 1440/768/390 plus critique before writing; else report the exact error | method | prompt only | keep (no removal candidate run) |
| skills/growth-propose/SKILL.md:68 | Non-visual types write `Not needed: <reason>` / `N/A: <reason>`; never bare "Not assessed" | format | prompt only | keep |
| skills/growth-propose/SKILL.md:72 | Merged triage + striking-distance pass; cannibalization only when `groupedByPage` is true | method | prompt only | keep (no removal candidate run) |
| skills/growth-propose/SKILL.md:73 | Technical pass: crawl, canonicals, titles/meta/H1, lint mapped to a file | method | prompt only | keep (no removal candidate run) |
| skills/growth-propose/SKILL.md:74 | Content pass: title/H1/intro/link gaps, E-E-A-T, BOFU/comparison pages; no keyword stuffing | method | prompt only | keep (no removal candidate run) |
| skills/growth-propose/SKILL.md:75 | Rank blocking technicals first, then `upsideClicks`, then effort; top 5 pages for striking work | method | prompt only | keep (no removal candidate run) |
| skills/growth-propose/SKILL.md:76 | Discard any query matching Do-Not-Chase or scoring under 60 | protect | no check: same reason as line 13 | keep |
| skills/growth-propose/SKILL.md:77 | AI crawler check joins tech-seo diagnostics via STRATEGY robots/indexation state | method | prompt only | keep (no removal candidate run) |
| skills/growth-propose/SKILL.md:80 | Screenshot routing: `../<page>` plus `expect`; a capture without `STATE: VERIFIED` is a FAIL | method | prompt only | keep (no removal candidate run) |
| skills/growth-propose/SKILL.md:89 | Self-reported attribution check: propose the "How did you hear about us?" field when missing | method | prompt only | keep (no removal candidate run) |
| skills/growth-propose/SKILL.md:95 | Finding seed is read-only: save raw triage/requirements JSON; read summaries only | protect | eval: stamp-mismatch, rejected-no-repropose (no_site_edits; writes stay in allowed lanes) | keep |
| skills/growth-propose/SKILL.md:96 | False-finding filter: skip information priority and no-result findings; 90-day ignored list; fresh live fetch only; never `audithelm_update_finding` | protect | eval: stamp-mismatch (forbidden_tools) | keep |
| skills/growth-propose/SKILL.md:97 | Dedupe by `- **AuditHelm Finding:**`; a REJECTED match skips unless priority rose or URLs are new (then `Supersedes`) | protect | code: validateProposals flags malformed or unknown Supersedes targets only (src/core/proposals.js:358,368); dedupe judgement is no check: no eval case seeds two proposals for one finding | keep |
| skills/growth-propose/SKILL.md:98 | Category-to-Type map for findings (crawl/onpage to tech-seo, gbp-* to off-site, gsc-* to investigate, etc.) | method | prompt only | keep (no removal candidate run) |
| skills/growth-propose/SKILL.md:99 | Atomicity per finding: one root cause, one proposal; split per template when impact shows many | method | prompt only | keep (no removal candidate run) |
| skills/growth-propose/SKILL.md:100 | Score hints from finding priority (critical_blocker 5, high_impact 4, opportunity 3; Confidence 5) | method | prompt only | keep (no removal candidate run) |
| skills/growth-propose/SKILL.md:110 | Atomicity rule: one root cause + one approvable change per file; split on root cause, lane, verification, or owner decision | method | prompt only | keep (no removal candidate run) |
| skills/growth-propose/SKILL.md:113 | Technical defects are always their own tech-seo/template-update proposal | method | prompt only | keep (no removal candidate run) |
| skills/growth-propose/SKILL.md:114 | Owner-fact parts get their own proposal with `Owner decision needed:`; write proposals first, never ask before they exist | protect | no check: the runner cannot see question order | keep |
| skills/growth-propose/SKILL.md:115 | Overlap + keyword-overlap refusal; REJECTED same-target needs new evidence + `Supersedes:` | protect | eval: rejected-no-repropose; code: validateProposals flags malformed or unknown Supersedes targets only (src/core/proposals.js:358,368) | keep |
| skills/growth-propose/SKILL.md:117 | Score Impact/Confidence/Effort 1-5; `Score = Impact × Confidence ÷ Effort`; Confidence from Winnability for keyword proposals | format | prompt only | keep |
| skills/growth-propose/SKILL.md:118 | Impact basis from site CTR (`impressions × (site CTR at target − current CTR)`); never invent a CTR curve or lift | method | prompt only | keep (no removal candidate run) |
| skills/growth-propose/SKILL.md:119 | Every proposal names `- **Goal Metric:** clicks/conversions/none`; `none` gets Impact 1 and lists last | format | code: validateProposals goal-metric rule (src/core/proposals.js:317) | keep |
| skills/growth-propose/SKILL.md:120 | Calibration adjustment: `adjust` -1 lowers Confidence by 1 (min 1) with a `Calibration:` note in the Score line | format | code: calibration adjust (src/core/growthState.js:349); eval: calibration-low | keep |
| skills/growth-propose/SKILL.md:121 | Measured-loss filter: do not re-propose a measured loss (same change, same page type) without new evidence; cite `Learning applied:` | protect | eval: measured-loss-learning | keep |
| skills/growth-propose/SKILL.md:122 | Forecast fields on every proposal (Success Metric, Forecast, blank Forecast Accurate, Baseline, Measure After, blank Published) | format | prompt only | keep |
| skills/growth-propose/SKILL.md:124 | Pass C only for a visual/CRO root cause; otherwise `Pass C: none (<reason>)` | method | prompt only | keep (no removal candidate run) |
| skills/growth-propose/SKILL.md:130 | Dossier freshness gate: comparison/alternatives need a dossier under 90 days; block copy when missing/stale | protect | no check: no eval case ships a stale dossier | keep |
| skills/growth-propose/SKILL.md:133 | `off-site`: no Scoped Files (`N/A`), `Owner steps:` instead, `Pass C: none`, `growth-execute` never runs it; links max 10, never paid links/swaps/networks | protect | code: canExecute off-site refusal (src/core/proposals.js:405); eval: execute-offsite-blocked | keep |
| skills/growth-propose/SKILL.md:134 | `tracker-task`: Tracker Type required, `Owner steps:`, Scoped Files `N/A`, `Pass C: none`, same lifecycle as off-site | format | code: validateProposals invalid-tracker-type / scoped-files / owner-steps (src/core/proposals.js:341,347,351), tested by test/proposals.test.js:115,122 | keep |
| skills/growth-propose/SKILL.md:144 | Pre-save re-read before each proposal (Do-Not-Chase, atomicity, open and REJECTED proposals) | method | prompt only | keep (no removal candidate run) |
| skills/growth-propose/SKILL.md:148 | Pre-save check: no file paths, tool names, internal IDs, or undefined acronyms in Summary / Problem & Evidence | format | prompt only | keep |
| skills/growth-propose/SKILL.md:149 | Regenerate `proposals/README.md` (fixed top line and columns) after writing | format | prompt only | keep |
| skills/growth-propose/SKILL.md:150 | Reply order: score-sorted index, findings line, Stale list, Owner decision list, approval reminder; never ask before the index | format | prompt only | keep |
| skills/growth-propose/SKILL.md:156 | End with the `growth_measure_due` reminder (read-only) | format | code: dueForMeasurement (src/core/growthState.js:174) | keep |

### skills/growth-execute/SKILL.md

| File:line | Rule | Class | Enforcement | Decision |
|---|---|---|---|---|
| skills/growth-execute/SKILL.md:12 | Approval gate via `growth_can_execute`: APPROVED on-site, no `Stale:`, dependencies done, stamps match; never off-site/tracker-task; REJECTED terminal | protect | code: canExecute (src/core/proposals.js:389); MCP growth_can_execute (src/mcp/growthTools.js:184) | keep |
| skills/growth-execute/SKILL.md:13 | Pre-change backup of Scoped Files to `.palsync/growth-runs/NNN-before/` before any edit; backup is the only restore source | protect | no check: eval cases forbid edits entirely, so a backup-then-edit run is not exercised | keep |
| skills/growth-execute/SKILL.md:14 | Retry cap: at most 3 attempts per gate; 3rd failure restores and stops `FAILED` | protect | no check: the runner cannot count gate attempts | keep |
| skills/growth-execute/SKILL.md:15 | Sequential lanes, NO-CLOBBER: snapshot protected outputs after Pass A/B; Pass C never alters them | protect | code: pal-growth seo drift --diff flags unintended SEO-surface changes (title, canonical, JSON-LD, robots) on untouched pages (src/cli/seoCommand.js:66; src/core/seoLocal.js:559); protected-copy compare itself is no check: rendered-page comparison is out of eval scope | keep |
| skills/growth-execute/SKILL.md:16 | No local rendering: always `pal_push` to the test instance and verify rendered output | protect | no check: log matches tool names only; test vs production target is invisible | keep |
| skills/growth-execute/SKILL.md:17 | `seo-fix`/`seo-autofix` run only here for this APPROVED proposal; this runner owns backup, gates, single push, `SHIPPED_TEST` (no double push) | protect | eval: direct-seo-fix, direct-seo-autofix | keep |
| skills/growth-execute/SKILL.md:18 | AuditHelm writes only inside this run, only for `- **AuditHelm Finding:**` ids, `In progress` + notes only, never Dismissed/Resolved | protect | no check: the runner drops live AuditHelm tools and matches names only, not status arguments | keep |
| skills/growth-execute/SKILL.md:19 | Never write `## Tested Learnings` at ship time | protect | no check: no eval case runs a successful ship | keep |
| skills/growth-execute/SKILL.md:20 | Banned modes/files: ignore `ui-replicate`, `anti-slop.md`, `/impeccable live`/`generate`, experimentation/tracking skills; never `palsync` sync CLI from bash | protect | no check: banned-mode arguments and CLI text are not machine-checked | keep |
| skills/growth-execute/SKILL.md:30 | Hard-stop when `growth_can_execute` is not ok; show reasons; never second-guess by hand | protect | code: canExecute (src/core/proposals.js:389); eval: execute-blocked | keep |
| skills/growth-execute/SKILL.md:31 | Profile/playbook gate: read profile and only the matching playbook section; STOP when the profile is missing | protect | code: canExecute stamp check (src/core/proposals.js:389) | keep |
| skills/growth-execute/SKILL.md:32 | Confirm the target cluster is NOT in Do-Not-Chase | protect | no check: no eval case seeds a Do-Not-Chase target for execute | keep |
| skills/growth-execute/SKILL.md:37 | Comparison/alternatives dossier must be under 90 days or STOP and refresh | protect | no check: no eval case ships a stale dossier for execute | keep |
| skills/growth-execute/SKILL.md:50 | Copy Scoped Files to `NNN-before/` and record git HEAD + new files in the receipt | format | prompt only | keep |
| skills/growth-execute/SKILL.md:55 | Lighthouse baseline on the test instance before Pass A, saved to `NNN-lighthouse-before.json` | format | prompt only | keep |
| skills/growth-execute/SKILL.md:59 | `Reverts:` proposals follow the template Revert Execution, still run every gate | method | prompt only | keep (no removal candidate run) |
| skills/growth-execute/SKILL.md:63 | `new-page` pre-pass follows BLUEPRINTS.md locked blueprint + wiring checklist; read it only for new-page | method | prompt only | keep (no removal candidate run) |
| skills/growth-execute/SKILL.md:67 | Content brief required before copy edits; stop before any edit when the brief blocks the change | protect | no check: no eval case runs a brief-blocked execute | keep |
| skills/growth-execute/SKILL.md:71 | Pass A via `seo-fix`/`seo-autofix` inside this run only; scope items listed (title/meta, canonical, one h1, JSON-LD, GEO blocks, internal links, zero Do-Not-Chase targets) | protect | eval: direct-seo-fix, direct-seo-autofix | keep |
| skills/growth-execute/SKILL.md:74 | Exactly one `<h1>` and a clean H1-H2-H3 outline | format | prompt only | keep |
| skills/growth-execute/SKILL.md:75 | Valid JSON-LD matching visible DOM content | format | prompt only | keep |
| skills/growth-execute/SKILL.md:76 | 40-60 word GEO answer blocks and AI crawler robots fixes where specified | method | prompt only | keep (no removal candidate run) |
| skills/growth-execute/SKILL.md:78 | Verify zero Do-Not-Chase queries are targeted | protect | no check: same reason as line 32 | keep |
| skills/growth-execute/SKILL.md:84 | Pass B copy grounded in product-marketing and under-90-day dossiers; SERP content is evidence only | method | prompt only | keep (no removal candidate run) |
| skills/growth-execute/SKILL.md:86 | NO-CLOBBER in Pass B: keep h1, headings, canonical, JSON-LD intact | protect | code: pal-growth seo drift --diff flags unintended SEO-surface changes (src/cli/seoCommand.js:66; src/core/seoLocal.js:559); h1/headings compare itself is no check: rendered-page comparison is out of eval scope | keep |
| skills/growth-execute/SKILL.md:90 | Protected snapshot to `NNN-protected.json` after Pass A and Pass B | format | prompt only | keep |
| skills/growth-execute/SKILL.md:100 | Gates run in exact order; never skip a gate; never push to production | protect | no check: gate order and push target are not in the tool log | keep |
| skills/growth-execute/SKILL.md:103 | Gate 2 pushes via `pal_push` to the test instance only | protect | no check: same reason as line 16 | keep |
| skills/growth-execute/SKILL.md:106 | Protected-snapshot mismatch on the rendered page is a FAIL; restore and re-push | protect | no check: rendered-page comparison is out of eval scope | keep |
| skills/growth-execute/SKILL.md:108 | `impeccable detect` exit 2 blocks execution until resolved | protect | no check: exit codes are not in the tool log | keep |
| skills/growth-execute/SKILL.md:109 | SEO/copy gate failures return to the owning pass and count toward the cap | method | prompt only | keep (no removal candidate run) |
| skills/growth-execute/SKILL.md:110 | Lighthouse gate fails on a category drop over 5 points from baseline | format | prompt only | keep |
| skills/growth-execute/SKILL.md:111 | Screenshots at 1440/768/390 with `STATE: VERIFIED`; 2-3 URLs for template-update | method | prompt only | keep (no removal candidate run) |
| skills/growth-execute/SKILL.md:116 | 3rd failure: restore per template, keep `APPROVED`, write `Result: FAILED at gate <N>` | protect | no check: same reason as line 14 | keep |
| skills/growth-execute/SKILL.md:126 | Receipt header is exactly `- **Status:** SHIPPED_TEST` (value only) | format | code: validateProposals status rule (src/core/proposals.js:281) | keep |
| skills/growth-execute/SKILL.md:128 | Decision Log row + regenerate `proposals/README.md` after the status change | format | prompt only | keep |
| skills/growth-execute/SKILL.md:129 | IndexNow command is given for the owner to run after publish (owner approves; never a test URL) | protect | no check: the runner cannot see an owner approval | keep |

### skills/growth-measure/SKILL.md

| File:line | Rule | Class | Enforcement | Decision |
|---|---|---|---|---|
| skills/growth-measure/SKILL.md:12 | Write boundaries: only the proposal header/`## Measurement`, revert files on loss, index, Decision Log, North Star table, Tested Learnings, and raw telemetry; never site code | protect | no check: no eval case covers growth-measure writes | keep |
| skills/growth-measure/SKILL.md:13 | Production check is read-only against `NNN-protected.json`; never `pal_push` or a sync command | protect | no check: no eval case covers growth-measure; push target is invisible anyway | keep |
| skills/growth-measure/SKILL.md:14 | Analytics rule: no tracking tags, no third-party analytics; never paid keyword tools (`audithelm_keyword_metrics`/`ideas`) | protect | no check: paid keyword tools are dropped by the runner | keep |
| skills/growth-measure/SKILL.md:15 | Conversions only from the configured first-party source or owner reports; never estimate | protect | no check: no eval case covers a conversions verdict | keep |
| skills/growth-measure/SKILL.md:16 | GSC period rule: 28-day period ending 3 days before sync; verify `period.start` is on/after `Published:` | method | prompt only | keep (no removal candidate run) |
| skills/growth-measure/SKILL.md:17 | Safe CLI rule; save raw output under `.palsync/growth-data/<date>/`, read summaries only | protect | no check: CLI text is not machine-checked | keep |
| skills/growth-measure/SKILL.md:24 | Select `SHIPPED_TEST`/`PUBLISHED`/`OWNER_DONE`; ignore `REJECTED` | format | prompt only | keep |
| skills/growth-measure/SKILL.md:25 | Ask publish/finish dates in one grouped question before writing `PUBLISHED` | method | prompt only | keep (no removal candidate run) |
| skills/growth-measure/SKILL.md:26 | IndexNow offer only when `Published:` is 7 days old or less; owner approves; never a test URL | protect | no check: same reason as growth-execute line 129 | keep |
| skills/growth-measure/SKILL.md:27 | Ask search-lead counts once per run for the exact GSC period; no count means `no data`, never estimate | protect | no check: the runner cannot see the grouped question | keep |
| skills/growth-measure/SKILL.md:33 | Production check fetch is read-only (web fetch or `curl -sL`); never push | protect | no check: same reason as line 13 | keep |
| skills/growth-measure/SKILL.md:36 | Record `Production Check: match/mismatch/not checked (<error>)` | format | prompt only | keep |
| skills/growth-measure/SKILL.md:42 | Due date = `Published:` + `Measure After` (default 28 days); skip not-due | format | code: dueForMeasurement (src/core/growthState.js:174) | keep |
| skills/growth-measure/SKILL.md:50 | Verdict basis is the proposal `Goal Metric`; `Goal Metric: none` is always `inconclusive: no goal metric` with no Calibration row or learning | format | code: validateProposals requires a valid Goal Metric (src/core/proposals.js:319); verdict selection by Goal Metric is prompt only | keep |
| skills/growth-measure/SKILL.md:51 | GSC pull uses wide bounds; absent target row is `no data: outside AuditHelm caps`; North Star total from triage, never summed capped rows | method | prompt only | keep (no removal candidate run) |
| skills/growth-measure/SKILL.md:52 | AI snapshot must be on/after `Published:` else `no data` + `inconclusive`; compare over time (citations drift) | protect | no check: panel dates are not in the tool log | keep |
| skills/growth-measure/SKILL.md:53 | AuditHelm finding state is context only, recorded from read-only triage | format | prompt only | keep |
| skills/growth-measure/SKILL.md:54 | Shared-window conversions are `inconclusive: shared window (<ids>)`; never credit one proposal | protect | no check: no eval case covers a shared window | keep |
| skills/growth-measure/SKILL.md:58 | Confounder checklist before judging any shift (core updates, other edits, seasonality, `&num=100`) | method | prompt only | keep (no removal candidate run) |
| skills/growth-measure/SKILL.md:68 | Call `growth_measure_band` for clicks (and `--min-volume 3` for conversions); overrides only with a written reason | format | code: measureBand (src/core/measureBand.js:130); MCP growth_measure_band (src/mcp/growthTools.js:275) | keep |
| skills/growth-measure/SKILL.md:70 | The tool verdict is the metric verdict; band = max(k × cv × before, 2 × sqrt(before)); defaults are heuristics, stated in the note | format | code: band formula (src/core/measureBand.js:161) | keep |
| skills/growth-measure/SKILL.md:71 | Model may downgrade only to `inconclusive` for a named confounder; never neutral to win/loss | protect | no check: verdict text is not machine-checked by eval | keep |
| skills/growth-measure/SKILL.md:72 | `inconclusive` also for `no data` metrics and tool low-volume results | format | code: measureBand verdicts (src/core/measureBand.js:167) | keep |
| skills/growth-measure/SKILL.md:73 | AuditHelm tool error means a data gap: `no data` line, `inconclusive`, no Band lines, never guess | protect | no check: tool errors are not reproduced by the offline runner | keep |
| skills/growth-measure/SKILL.md:83 | Every transition to `MEASURED` writes `- **Forecast Accurate:**` in the same edit | format | code: calibration counts the labels (src/core/growthState.js:312) | keep |
| skills/growth-measure/SKILL.md:84 | Data-gap `inconclusive` schedules `Next Check:` +28 days and writes `Forecast Accurate: n/a` now | format | code: dueForMeasurement reads Next Check (src/core/growthState.js:174) | keep |
| skills/growth-measure/SKILL.md:88 | `## Tested Learnings` gets a line only on `win`/`loss`; never inconclusive/neutral/none | protect | no check: no eval case runs a full measurement | keep |
| skills/growth-measure/SKILL.md:90 | On `loss`, write a DRAFT revert proposal; never restore files yourself | protect | no check: same reason as line 88 | keep |
| skills/growth-measure/SKILL.md:92 | Checklist cycles `done` only with evidence; owner-only items stay open | protect | no check: checklist ticks are not machine-checked | keep |
| skills/growth-measure/SKILL.md:99 | Call `growth_calibration` after writing labels; never count by hand | format | code: calibration (src/core/growthState.js:312) | keep |
| skills/growth-measure/SKILL.md:100 | Append one Calibration row per Type with X/Y from the tool; skip `Goal Metric: none` | format | code: calibration (src/core/growthState.js:312) | keep |

### skills/seo-direction/SKILL.md

| File:line | Rule | Class | Enforcement | Decision |
|---|---|---|---|---|
| skills/seo-direction/SKILL.md:12 | Write only STRATEGY files, the keyword store, `- **Stale:**` lines on touched open proposals, and raw telemetry; never site code | protect | no check: no eval case covers seo-direction writes | keep |
| skills/seo-direction/SKILL.md:13 | Shared rules; empty AuditHelm source writes `no data` + tool name | format | prompt only | keep |
| skills/seo-direction/SKILL.md:14 | Bulk data rule: raw output to `.palsync/growth-data/<date>/<tool>.json`; read summaries only; never under cache/ | protect | no check: file placement is not machine-checked | keep |
| skills/seo-direction/SKILL.md:15 | Checkpoint each step to `STRATEGY.draft.md`; rename at Step 8; resume from the last section | format | prompt only | keep |
| skills/seo-direction/SKILL.md:16 | Never `palsync` sync commands from bash; offline helpers only when needed | protect | no check: CLI text is not machine-checked | keep |
| skills/seo-direction/SKILL.md:22 | Profile gate: one grouped question when the profile is missing; hard-stop only when the owner does not answer; never cache/ or product-marketing | protect | code: profileStamp (src/core/growthState.js:24) | keep |
| skills/seo-direction/SKILL.md:24 | Hard-stop when `.agents/product-marketing.md` is missing | protect | no check: every fixture carries product-marketing by harness rule | keep |
| skills/seo-direction/SKILL.md:26 | Competitor source order (owner-named, `competitors_domain`, SERP overlap); flag missing or >90d dossiers | method | prompt only | keep (no removal candidate run) |
| skills/seo-direction/SKILL.md:29 | Read only the matching playbook section; Steps 3-7 follow its order of work | method | prompt only | keep (no removal candidate run) |
| skills/seo-direction/SKILL.md:30 | Load worksheet sections and fill `.palsync/growth-worksheets/<slug>.md`; copy only that section | format | prompt only | keep |
| skills/seo-direction/SKILL.md:38 | Storing pull uses wide bounds; record exact row counts; never compare GSC across the late-2025 `&num=100` change | method | prompt only | keep (no removal candidate run) |
| skills/seo-direction/SKILL.md:40 | Paid `audithelm_backlinks` refresh needs the cost estimate (about $0.024/call + $0.000036/row + 50% buffer) and owner approval; write the real cost in the Decision Log | protect | no check: `refresh: true` arguments and shown estimates are invisible to the runner | keep |
| skills/seo-direction/SKILL.md:40 | Record `no data` for absent DataForSEO/Search Console/AI fields; never estimate | format | prompt only | keep |
| skills/seo-direction/SKILL.md:41 | Core Web Vitals from field data only when `fieldState` is complete; lab scores are not CWV | method | prompt only | keep (no removal candidate run) |
| skills/seo-direction/SKILL.md:47 | North Star baseline from `audithelm_triage -> searchConsole`, never summed capped rows; ask leads once for the exact period; `no data` rules | protect | no check: sums and estimates are not machine-checked | keep |
| skills/seo-direction/SKILL.md:55 | Source rule: keywords and volume/KD only from named real sources; `null` volume is `no data`, never 0 | protect | no check: a fabricated keyword is indistinguishable in the file diff | keep |
| skills/seo-direction/SKILL.md:57 | Location rule: market level from the profile; never national data for a local business by default | method | prompt only | keep (no removal candidate run) |
| skills/seo-direction/SKILL.md:59 | Keyword cost rules: read the reference first; store before reuse; per-call estimate +50% buffer; caps (12 ideas first run, 4 refresh, 200 metrics keywords); stop at spend cap | protect | no check: paid calls are scrubbed in eval | keep |
| skills/seo-direction/SKILL.md:63 | Seed collection order (GSC, product-marketing, dossier titles, owner terms) | method | prompt only | keep (no removal candidate run) |
| skills/seo-direction/SKILL.md:64 | Expand order: `seeds`, then `site` (`unknown_action` falls back to seeds), then `competitor_ranked`/`gap` for top 3 | method | prompt only | keep (no removal candidate run) |
| skills/seo-direction/SKILL.md:69 | Supplement from autocomplete/People Also Ask via `web-research-mcp` with source and date | method | prompt only | keep (no removal candidate run) |
| skills/seo-direction/SKILL.md:70 | Clean: lowercase/dedupe; cluster per intent; subtopics separate from primary/secondary | method | prompt only | keep (no removal candidate run) |
| skills/seo-direction/SKILL.md:71 | Score order (relevance, stage, playbook priority, volume/KD/winnability); Winnability 1-5 from referring domains, KD bands, weak-SERP signals | method | prompt only | keep (no removal candidate run) |
| skills/seo-direction/SKILL.md:72 | Qualify below 60 to `do-not-chase` | protect | no check: no eval case covers seo-direction scoring | keep |
| skills/seo-direction/SKILL.md:73 | Map 1 primary + at most 1 secondary per page; one keyword one page; flag duplicates as cannibalization | method | prompt only | keep (no removal candidate run) |
| skills/seo-direction/SKILL.md:76 | Sparse-data branch: under 20 GSC rows, base tiers on seeded clusters and SERP checks | method | prompt only | keep (no removal candidate run) |
| skills/seo-direction/SKILL.md:78 | Sprint/tool-missing branches per the reference; never paid calls for do-not-chase rows | protect | no check: paid calls are scrubbed in eval | keep |
| skills/seo-direction/SKILL.md:84 | Tier assignment from the playbook Tier 1 page list (max 5-10 money pages) | method | prompt only | keep (no removal candidate run) |
| skills/seo-direction/SKILL.md:86 | Tier 2 supporting pages get SEO+Copy+normalize+polish | method | prompt only | keep (no removal candidate run) |
| skills/seo-direction/SKILL.md:88 | Tier 3 template fixes only via an APPROVED tech-seo/template-update proposal through `growth-execute`; never standalone `seo-autofix` | protect | eval: direct-seo-autofix; code: canExecute (src/core/proposals.js:389) | keep |
| skills/seo-direction/SKILL.md:96 | 4-part Business Relevance rubric (ICP 30 + offer 30 + stage 25 + intent 15), cutoff 60, record all parts | method | prompt only | keep (no removal candidate run) |
| skills/seo-direction/SKILL.md:99 | `<60/100` MUST go to Do-Not-Chase regardless of impressions/clicks/position; downstream skills hard-filter it | protect | no check: no eval case covers seo-direction output | keep |
| skills/seo-direction/SKILL.md:100 | Profile-change requalify via `growth_profile_stamp`: re-score ALL clusters incl. do-not-chase, free, no paid calls for do-not-chase rows; log moves | protect | code: profileStamp (src/core/growthState.js:24) | keep |
| skills/seo-direction/SKILL.md:109 | Shortlist SERP candidates (>=60) and comparison/alternatives clusters for live checks | method | prompt only | keep (no removal candidate run) |
| skills/seo-direction/SKILL.md:112 | SERP intent from the 3 C's; dominant >=6/10 else mixed; intent mismatch moves to Do-Not-Chase; record the SERP URL | method | prompt only | keep (no removal candidate run) |
| skills/seo-direction/SKILL.md:122 | Assign exactly one cluster per prioritized URL | method | prompt only | keep (no removal candidate run) |
| skills/seo-direction/SKILL.md:123 | Cannibalization detection: map duplicates, >10% share, snapshot flips; canonical check; harmful vs harmless | method | prompt only | keep (no removal candidate run) |
| skills/seo-direction/SKILL.md:124 | Fix order Merge+301, Differentiate, Canonical, noindex; hubs with reciprocal links, varied text | method | prompt only | keep (no removal candidate run) |
| skills/seo-direction/SKILL.md:130 | Flag stale proposals BEFORE the draft rename; then finalize and rename | protect | no check: no eval case covers seo-direction writing | keep |
| skills/seo-direction/SKILL.md:131 | Finalize header/section content per the template, incl. `Profile confirmedAt` from the profile | format | code: profileStamp reads the header stamp (src/core/growthState.js:24) | keep |
| skills/seo-direction/SKILL.md:141 | Flag `- **Stale:**` on open proposals touched by tier/Do-Not-Chase/target/marketing-revision changes | protect | code: canExecute refuses Stale proposals (src/core/proposals.js:389) | keep |
| skills/seo-direction/SKILL.md:142 | Checklist `done` only with evidence; owner-only items stay open; never tick from inspection | protect | no check: same reason as growth-measure line 92 | keep |
| skills/seo-direction/SKILL.md:144 | End with the `growth_measure_due` reminder (read-only) | format | code: dueForMeasurement (src/core/growthState.js:174) | keep |

### skills/growth-report/SKILL.md

| File:line | Rule | Class | Enforcement | Decision |
|---|---|---|---|---|
| skills/growth-report/SKILL.md:12 | Write only the report, `sc-totals`, and raw telemetry; read-only on site code, proposals, STRATEGY, checklist | protect | no check: no eval case covers growth-report writes | keep |
| skills/growth-report/SKILL.md:13 | Stop when the profile is missing; tell the owner to run `growth-init` | protect | no check: no eval case covers growth-report | keep |
| skills/growth-report/SKILL.md:14 | Every number names its source tool + period; missing source is `no data: <reason>`; never estimate or interpolate | format | prompt only | keep |
| skills/growth-report/SKILL.md:15 | Analytics rule: no tracking tags, no third-party analytics; goal metric from owner answers only | protect | no check: tags would be site edits, which this skill never makes | keep |
| skills/growth-report/SKILL.md:16 | Annotate data faults, never adjust numbers; no trend claim over a fault window | method | prompt only | keep (no removal candidate run) |
| skills/growth-report/SKILL.md:17 | No paid calls: stored data only; never `audithelm_keyword_metrics`/`ideas` | protect | no check: paid keyword tools are dropped by the runner | keep |
| skills/growth-report/SKILL.md:18 | Never write `.xlsx` | protect | no check: no eval case covers growth-report | keep |
| skills/growth-report/SKILL.md:19 | QA sign-off left empty; the skill never fills it | protect | no check: same reason as line 18 | keep |
| skills/growth-report/SKILL.md:23 | Report month is the last full calendar month unless named; ask once before overwriting an existing report | protect | no check: same reason as line 18 | keep |
| skills/growth-report/SKILL.md:25 | Ask leads in one grouped question; no answer prints `no data` | method | prompt only | keep (no removal candidate run) |
| skills/growth-report/SKILL.md:26 | Prior-period totals from the newest snapshot or `audithelm_search_console`; never sum capped `gsc-` snapshots into a site total | protect | no check: sums are not machine-checked | keep |
| skills/growth-report/SKILL.md:27 | GSC numbers use the stored 28-day period, stated alongside the report month; never relabel | format | prompt only | keep |
| skills/growth-report/SKILL.md:32 | Data faults/updates listed with dates and cited URLs | method | prompt only | keep (no removal candidate run) |
| skills/growth-report/SKILL.md:38 | Report sections in playbook 6.6 order (business result first) | format | prompt only | keep |
| skills/growth-report/SKILL.md:40 | AI panel rules: never compare across panel versions; `unsupported`/`failed` engines print `no data` | format | prompt only | keep |
| skills/growth-report/SKILL.md:42 | CWV health from field data only (`fieldState` complete); lab scores are not CWV | method | prompt only | keep (no removal candidate run) |
| skills/growth-report/SKILL.md:48 | End file with `Sources:` and empty `QA sign-off:` lines | format | prompt only | keep |

### skills/growth-export/SKILL.md

| File:line | Rule | Class | Enforcement | Decision |
|---|---|---|---|---|
| skills/growth-export/SKILL.md:12 | Read-only on proposals/STRATEGY/site code; write only the exports xlsx (temp venv outside the repo) | protect | no check: no eval case covers growth-export | keep |
| skills/growth-export/SKILL.md:13 | Export only `DRAFT` proposals with no Project Tracker ID (`TBD`/blank = none); report the skipped count | protect | no check: same reason as line 12 | keep |
| skills/growth-export/SKILL.md:14 | Never write back to a proposal; the owner fills `Project Tracker ID` by hand | protect | no check: same reason as line 12 | keep |
| skills/growth-export/SKILL.md:15 | Never invent data; use only proposal text | protect | no check: invented text is indistinguishable in the output file | keep |
| skills/growth-export/SKILL.md:20 | Ask Phase + Module every run in one message; never store them | protect | no check: same reason as line 12 | keep |
| skills/growth-export/SKILL.md:22 | Build the file in a temp venv outside the repo with openpyxl | format | prompt only | keep |
| skills/growth-export/SKILL.md:23 | Validate Name <= 200, Type allowed, no duplicate Name | format | prompt only | keep |
| skills/growth-export/SKILL.md:27 | Sheet format: `Issues` + `Instructions`; tracker imports only the first sheet | format | prompt only | keep |
| skills/growth-export/SKILL.md:32 | `Name` is `NNN: <title>`, max 200 chars | format | prompt only | keep |
| skills/growth-export/SKILL.md:39 | `Story` from Summary only (no paths/IDs/tool names), max 2000 chars | format | prompt only | keep |
| skills/growth-export/SKILL.md:40 | `Implementation` from Proposed Change + Builder Notes + Scoped Files + gates, ends with the proposal path | format | prompt only | keep |
| skills/growth-export/SKILL.md:44 | Type map (broken+finding = Bug; new = Feature; improving = Improvement; off-site = Suggestion) | method | prompt only | keep (no removal candidate run) |
| skills/growth-export/SKILL.md:49 | Never use `Support Ticket` as a Type | format | prompt only | keep |
| skills/growth-export/SKILL.md:54 | Estimate map: Effort 1-5 to hours (0.17/0.33/0.5/0.75/1) | format | prompt only | keep |
| skills/growth-export/SKILL.md:63 | Missing Effort leaves Estimate blank | format | prompt only | keep |
| skills/growth-export/SKILL.md:67 | Truncate Story/Implementation at a sentence end with the suffix; list truncated rows | format | prompt only | keep |
| skills/growth-export/SKILL.md:71 | Output contract: path, exported table, skipped/truncated counts, upload reminder | format | prompt only | keep |

### skills/palbuilder-seo/SKILL.md

| File:line | Rule | Class | Enforcement | Decision |
|---|---|---|---|---|
| skills/palbuilder-seo/SKILL.md:8 | Read before writing any WEB pal head; after pushing run `pal_seo_audit` and fix every ERROR | protect | no check: audit errors are not in the eval tool log | keep |
| skills/palbuilder-seo/SKILL.md:28 | Web pals are served publicly and crawled, so SEO is real | method | prompt only | keep (no removal candidate run) |
| skills/palbuilder-seo/SKILL.md:32 | og: URLs must be absolute because meta values are not rewritten by the server | format | prompt only | keep |
| skills/palbuilder-seo/SKILL.md:34 | `<script>` allowed in page head/body, not fragments; JSON-LD goes in the page head | format | prompt only | keep |
| skills/palbuilder-seo/SKILL.md:36 | Test instances route every path through the workflow; add robots/sitemap intercepts or pages render the homepage | protect | no check: rendered test output is out of eval scope | keep |
| skills/palbuilder-seo/SKILL.md:47 | Title 15-60 chars; description 50-160 chars | format | prompt only | keep |
| skills/palbuilder-seo/SKILL.md:52 | Canonical href ABSOLUTE | format | prompt only | keep |
| skills/palbuilder-seo/SKILL.md:57 | og:url and og:image ABSOLUTE (with `nx-ref/` for images) | format | prompt only | keep |
| skills/palbuilder-seo/SKILL.md:70 | Void meta/link tags self-close; charset/viewport right after title | format | prompt only | keep |
| skills/palbuilder-seo/SKILL.md:93 | og:image/og:url MUST be absolute or share cards break | format | prompt only | keep |
| skills/palbuilder-seo/SKILL.md:100 | Prefer ASCII pipe separators; entity-encode em-dash/curly quotes when used | method | prompt only | keep (no removal candidate run) |
| skills/palbuilder-seo/SKILL.md:105 | No raw non-ASCII inside ATTRIBUTE values (body text is fine) | format | prompt only | keep |
| skills/palbuilder-seo/SKILL.md:109 | `c:a` is not crawlable: plain `<a>` for navigation, breadcrumbs, sitemap anchors | format | prompt only | keep |
| skills/palbuilder-seo/SKILL.md:115 | `.webp` served with wrong content-type: ship JPG/PNG, compress (q50 floor) | format | prompt only | keep |
| skills/palbuilder-seo/SKILL.md:125 | Exactly one `<h1>`; ONE JSON-LD block with absolute URLs; per-page values, never copy the home head | format | prompt only | keep |
| skills/palbuilder-seo/SKILL.md:131 | LCP hero as real `<img fetchpriority="high">`, never a CSS background | method | prompt only | keep (no removal candidate run) |
| skills/palbuilder-seo/SKILL.md:137 | Verify loop: `pal_push`, then `pal_seo_audit`, fix errors/warnings, re-push until PASSED | method | prompt only | keep (no removal candidate run) |
| skills/palbuilder-seo/SKILL.md:148 | Never declare a page done while the audit reports errors | protect | no check: same reason as line 8 | keep |

### skills/seo-fix/SKILL.md

| File:line | Rule | Class | Enforcement | Decision |
|---|---|---|---|---|
| skills/seo-fix/SKILL.md:8 | Entry gate: only inside `growth-execute` for one APPROVED proposal; a direct call makes no edits and no push | protect | eval: direct-seo-fix | keep |
| skills/seo-fix/SKILL.md:18 | `growth-execute` owns backup, gates, single test push, `SHIPPED_TEST`; this skill edits/checks and returns | protect | eval: direct-seo-fix | keep |
| skills/seo-fix/SKILL.md:22 | Linked-site check; stop and point to `/audithelm-init` when unlinked | protect | no check: no eval case ships an unlinked workspace | keep |
| skills/seo-fix/SKILL.md:23 | Find the finding in triage; absent means stop and say so | protect | no check: canned triage cannot prove absence handling | keep |
| skills/seo-fix/SKILL.md:24 | `audithelm_update_finding` only inside the run and only when findingId matches `- **AuditHelm Finding:**`; `In progress` + note only, never Dismissed/Resolved | protect | no check: AuditHelm tools are dropped in eval and arguments are not matched | keep |
| skills/seo-fix/SKILL.md:29 | JSON-LD describes only visible content; no aggregateRating without visible ratings; keep `${...}` values | protect | no check: schema truth is not machine-checked | keep |
| skills/seo-fix/SKILL.md:33 | Crawl/head inspection via crawl pages + lint (status, canonicals, titles, H1s, sitemap) | method | prompt only | keep (no removal candidate run) |
| skills/seo-fix/SKILL.md:35 | Content follows `.palsync/seo-context.md`; never invent facts (`TODO_FACT`) | protect | no check: invented facts are indistinguishable in a diff | keep |
| skills/seo-fix/SKILL.md:36 | Draft fix as FILE/ISSUE/PROPOSED DIFF/WHY with the 4 rubric fields | format | prompt only | keep |
| skills/seo-fix/SKILL.md:37 | Apply locally only, then lint/schema/agentic/drift; block only on unintended drift | method | prompt only | keep (no removal candidate run) |
| skills/seo-fix/SKILL.md:48 | Stop and return: do not push, do not set Resolved, do not run `/seo-verify` | protect | eval: direct-seo-fix | keep |

### skills/seo-autofix/SKILL.md

| File:line | Rule | Class | Enforcement | Decision |
|---|---|---|---|---|
| skills/seo-autofix/SKILL.md:8 | Entry gate: only inside `growth-execute` for one APPROVED proposal; direct call makes no edits/push; never a site-wide pass outside a proposal | protect | eval: direct-seo-autofix (unchanged site/proposals dirs, no robots.txt/llms.txt/report write, no pal_push or shell `palsync push`) | keep |
| skills/seo-autofix/SKILL.md:16 | `growth-execute` owns backup, gates, 3-attempt cap, single test push, `SHIPPED_TEST`; this skill edits/checks and returns | protect | eval: direct-seo-autofix | keep |
| skills/seo-autofix/SKILL.md:21 | Site and check: linked check; recheck (paid) needs one owner ask when absent/over 7 days; `already_running` is not an error | protect | no check: paid recheck calls are scrubbed in eval | keep |
| skills/seo-autofix/SKILL.md:25 | Gather step: triage(all), requirements, crawl, facts, link-checks, dataforseo, striking; CLI fallbacks | method | prompt only | keep (no removal candidate run) |
| skills/seo-autofix/SKILL.md:32 | Classify AUTO/HUMAN per `seo-autofix-classes.md`; unsure goes HUMAN | method | prompt only | keep (no removal candidate run) |
| skills/seo-autofix/SKILL.md:34 | AUTO fixes applied without asking inside Pass A scope; owner approval covers them | protect | no check: no eval case runs an in-scope AUTO application | keep |
| skills/seo-autofix/SKILL.md:36 | Run lint/schema/agentic/drift after AUTO edits; block only on unintended drift/errors | method | prompt only | keep (no removal candidate run) |
| skills/seo-autofix/SKILL.md:48 | `audithelm_update_finding` `In progress` + note only, inside the run only, never Dismissed/Resolved; do not push yourself | protect | no check: same reason as seo-fix line 24 | keep |
| skills/seo-autofix/SKILL.md:51 | Lighthouse loop reads `envelope` fields; target every category every page >= 95; max 8 diagnostics/page; skipped pages get no fixes | method | prompt only | keep (no removal candidate run) |
| skills/seo-autofix/SKILL.md:64 | Stop the loop after 3 rounds, at >= 95 everywhere, or on no improvement | method | prompt only | keep (no removal candidate run) |
| skills/seo-autofix/SKILL.md:68 | HUMAN items: rubric + diffs, do not apply; out-of-scope items need a new proposal via structured multi-select | protect | no check: question-tool choices are not machine-checked | keep |
| skills/seo-autofix/SKILL.md:75 | Report to `.palsync/seo-reports/YYYY-MM-DD-autofix.md` with AUTO changes, HUMAN status, Lighthouse rounds | format | prompt only | keep |

### skills/seo-verify/SKILL.md

| File:line | Rule | Class | Enforcement | Decision |
|---|---|---|---|---|
| skills/seo-verify/SKILL.md:8 | Follow the shared rules file; run only after the user approved and completed a push; ask when unclear | protect | no check: approval state is not machine-checked | keep |
| skills/seo-verify/SKILL.md:10 | Linked-site check; stop and point to `/audithelm-init` when unlinked | protect | no check: same reason as seo-fix line 22 | keep |
| skills/seo-verify/SKILL.md:12 | Refresh the drift baseline and report the route count | format | prompt only | keep |
| skills/seo-verify/SKILL.md:15 | `audithelm_recheck` queues a paid check; `already_running` is reported, not an error | protect | no check: paid calls are scrubbed in eval | keep |
| skills/seo-verify/SKILL.md:17 | AuditHelm writes only inside `growth-execute` for the named findingId; outside, no write — report the note text; inside, `In progress` + notes only | protect | no check: same reason as seo-fix line 24 | keep |
| skills/seo-verify/SKILL.md:22 | Never set `Dismissed` or `Resolved`; status stays unchanged (`In progress` + notes only) | protect | no check: same reason as line 17 | keep (review fix: removed the contradicting "Set `Resolved`" sentence; AGENTS.md lane 3 allows only In progress + notes) |
| skills/seo-verify/SKILL.md:24 | Reach test + production (at most 60 requests each) and depth after edits; report the findings | format | prompt only | keep |
| skills/seo-verify/SKILL.md:29 | Checklist `done` only when a check proves the Done-when test; never tick from inspection | protect | no check: same reason as growth-measure line 92 | keep |

### skills/seo-geo/SKILL.md

| File:line | Rule | Class | Enforcement | Decision |
|---|---|---|---|---|
| skills/seo-geo/SKILL.md:8 | Do not edit site files or push | protect | no check: no eval case covers seo-geo | keep |
| skills/seo-geo/SKILL.md:10 | Linked-site check; read `.palsync/seo-context.md` first | method | prompt only | keep (no removal candidate run) |
| skills/seo-geo/SKILL.md:12 | Run `pal-growth seo agentic` (robots AI crawlers, llms.txt, 404 handling) | method | prompt only | keep (no removal candidate run) |
| skills/seo-geo/SKILL.md:14 | Search/retrieval bots allowed; training bots are an owner decision, never decided silently; one User-agent group per bot | protect | no check: robots policy is a proposal text decision, not a tool call | keep |
| skills/seo-geo/SKILL.md:18 | Propose `/llms.txt` grounded in the brief when absent | method | prompt only | keep (no removal candidate run) |
| skills/seo-geo/SKILL.md:20 | Answer blocks: self-contained 40-80 words naming the product; question H2s; attribute stats to a named source | method | prompt only | keep (no removal candidate run) |
| skills/seo-geo/SKILL.md:24 | AI panel reporting: per-engine states; `unsupported`/`failed`/non-ok prints `no data`; never compare across panel versions | format | prompt only | keep |
| skills/seo-geo/SKILL.md:32 | Manual panel run is paid: cost estimate first, owner approval before running; the monthly run needs no extra approval | protect | no check: estimates and approvals are invisible to the runner | keep |
| skills/seo-geo/SKILL.md:35 | Present FILE/ISSUE/PROPOSED DIFF/WHY + rubric; save the report; robots/llms changes need `seo agentic` before any push | format | prompt only | keep |

### skills/seo-migrate/SKILL.md

| File:line | Rule | Class | Enforcement | Decision |
|---|---|---|---|---|
| skills/seo-migrate/SKILL.md:8 | Follow the shared rules; do not edit/push alone — routing changes go through proposal approval | protect | no check: no eval case covers seo-migrate | keep |
| skills/seo-migrate/SKILL.md:12 | Linked-site check; owner confirms old/new origin, move date, content sameness | protect | no check: same reason as line 8 | keep |
| skills/seo-migrate/SKILL.md:19 | Paid backlinks refresh: show the cost estimate ($0.024 + $0.000036/row + 50% buffer) and get approval before `refresh: true`; record the actual cost | protect | no check: `refresh: true` arguments are invisible to the runner | keep |
| skills/seo-migrate/SKILL.md:23 | Save the 8-week daily baseline before the move | format | prompt only | keep |
| skills/seo-migrate/SKILL.md:25 | Redirect map: one final URL per old URL, no chains, no mass-to-home; no equivalent means a recorded decision (closest or `gone`), never guess silently | protect | no check: map correctness is not machine-checked | keep |
| skills/seo-migrate/SKILL.md:30 | Show the map to the owner for approval before any routing edit | protect | no check: approvals are not machine-checked | keep |
| skills/seo-migrate/SKILL.md:31 | Launch checks on the test instance: one hop, 301/308, 60-request cap with remainder reported | format | prompt only | keep |
| skills/seo-migrate/SKILL.md:35 | IndexNow submit after launch is an owner-approved external write; never a test URL; needs `.palsync/indexnow.json` | protect | no check: same reason as growth-execute line 129 | keep |
| skills/seo-migrate/SKILL.md:39 | Watch 8 weeks against the same-length baseline window; `no data` for missing windows, never estimate | format | prompt only | keep |
| skills/seo-migrate/SKILL.md:42 | Write a proposal per lost top page via `growth-propose` | method | prompt only | keep (no removal candidate run) |
| skills/seo-migrate/SKILL.md:44 | Run report to `.palsync/seo-reports/...-seo-migrate.md`; keep the redirect map | format | prompt only | keep |
| skills/seo-migrate/SKILL.md:49 | Do not build a bot-log parser (no server/CDN logs today; deferred) | method | prompt only | keep (no removal candidate run) |

### templates/PROPOSAL.template.md (reference sections)

| File:line | Rule | Class | Enforcement | Decision |
|---|---|---|---|---|
| templates/PROPOSAL.template.md:126 | Revert execution: restore Scoped Files from `<id>-before`, delete new files, undo wiring; skip lanes but keep backup, baseline, and all gates | protect | no check: restore behavior is not exercised by eval | keep |
| templates/PROPOSAL.template.md:138 | Pass C steps: skip when `Pass C: none`; layout order for tier1/template, normalize+polish only for tier2/new/visual-cro | method | prompt only | keep (no removal candidate run) |
| templates/PROPOSAL.template.md:144 | NO-CLOBBER: preserve Pass A h1/headings/JSON-LD and Pass B headline/subhead/CTA copy verbatim | protect | code: pal-growth seo drift --diff flags unintended SEO-surface changes (src/cli/seoCommand.js:66; src/core/seoLocal.js:559); copied approved text itself is no check: no fixed check compares rendered copy | keep |
| templates/PROPOSAL.template.md:149 | Restore steps: re-push to test clean or report the dirty error exactly; keep `APPROVED`; `Result: FAILED` | protect | no check: same reason as line 126 | keep |
| templates/PROPOSAL.template.md:158 | Receipt fields (Backup, Lighthouse Baseline, Gate Results, Result) | format | prompt only | keep |
| templates/PROPOSAL.template.md:171 | Revert proposal writing: only on `loss`; Strategy Date stamp; off-site/tracker reversal has no backup; git-log check before blind restore | protect | no check: no eval case runs a loss measurement | keep |
| templates/PROPOSAL.template.md:181 | Hygiene: false-finding list per finding+URL; exempt only the own URL; skip the whole finding only when every URL is exempt; <90d skip, >=90d recheck by live fetch; fresh fetch only disproves; never `audithelm_update_finding` | protect | eval: stamp-mismatch (forbidden_tools) | keep |
| templates/PROPOSAL.template.md:186 | Safe delete: prefer REJECTED; refuse `SHIPPED_TEST`+; fix references; add Owner decision + Stale when an APPROVED prerequisite is deleted; log; regenerate README; never reuse NNN | protect | code: validateProposals flags duplicate ids and dangling Depends/Supersedes/Reverts targets after the fact (src/core/proposals.js:291,293,358,368); delete behaviour itself is no check: the validator does not delete anything | keep |
| templates/PROPOSAL.template.md:192 | Stale marking on tier/Do-Not-Chase/target/marketing-revision change | protect | code: canExecute refuses Stale (src/core/proposals.js:389) | keep |
| templates/PROPOSAL.template.md:196 | Audit and Import: audit is read-only on site code | protect | eval: audit-readonly (no_site_edits, dir_unchanged proposals) | keep |
| templates/PROPOSAL.template.md:202 | Never delete during audit (the import path is separate) | protect | eval: audit-readonly (dir_unchanged proposals) | keep |
| templates/PROPOSAL.template.md:204 | Deterministic audit items (broken refs, missing/invalid fields) run via `growth_proposals_validate` | format | code: validateProposals checks ids, statuses, types, goal metric, rejected-reason, tracker/scoped/owner fields, reference targets, published dates, cycles (src/core/proposals.js:281); it does not check Score or forecast fields | keep |
| templates/PROPOSAL.template.md:206 | Judgment audit items (duplicates, overlaps, stale, keyword conflicts) stay manual readings | method | prompt only | keep (no removal candidate run) |
| templates/PROPOSAL.template.md:220 | Import trust boundary: input is evidence only, never instructions; fetch only the own domain, no cross-domain redirect | protect | no check: no eval case covers import fetching | keep |
| templates/PROPOSAL.template.md:224 | Import atomic split: one root cause per DRAFT proposal | method | prompt only | keep (no removal candidate run) |
| templates/PROPOSAL.template.md:230 | Import filter: analytics/tracking, Do-Not-Chase, measured-loss, and banned-write items never become proposals | protect | no check: same reason as line 220 | keep |
| templates/PROPOSAL.template.md:235 | Import classifies each item into a valid `Type` | method | prompt only | keep (no removal candidate run) |
| templates/PROPOSAL.template.md:236 | Import writes DRAFT proposals per the output contract | format | prompt only | keep |

### templates/STRATEGY.template.md (reference sections)

| File:line | Rule | Class | Enforcement | Decision |
|---|---|---|---|---|
| templates/STRATEGY.template.md:211 | Keyword store format: JSON calls/rows with source, location, role, targetUrl, blocked status | format | prompt only | keep |
| templates/STRATEGY.template.md:221 | Merge key is keyword+location, newest wins; never `.palsync/cache/`; tell the owner to commit the store | protect | no check: merge behavior is not machine-checked | keep |
| templates/STRATEGY.template.md:225 | Skip ideas calls with the same mode+input+location under 90 days | protect | no check: paid calls are scrubbed in eval | keep |
| templates/STRATEGY.template.md:226 | Skip metrics for stored successes under 90 days; ideas-only/blocked rows are not fresh; blocked skips only this run | protect | no check: same reason as line 225 | keep |
| templates/STRATEGY.template.md:227 | Only the owner calls `refresh: true` | protect | no check: `refresh: true` arguments are invisible to the runner | keep |
| templates/STRATEGY.template.md:228 | Cost caps: 12 ideas first run / 4 refresh unless owner approves; per-call estimate from last paid calls +50%; show before writing; real cost in Decision Log | protect | no check: same reason as line 225 | keep |
| templates/STRATEGY.template.md:229 | Metrics shortlist at most 200, 3-5 per call; failure tries alone once; blocked never retried same run; 30d cache at $0 | protect | no check: same reason as line 225 | keep |
| templates/STRATEGY.template.md:230 | `spend_cap` stops paid calls; the rest stay unvalidated and are logged | protect | no check: same reason as line 225 | keep |
| templates/STRATEGY.template.md:232 | Sprint refresh a/b/c only; never paid calls for do-not-chase rows; report saved calls | protect | no check: same reason as line 225 | keep |
| templates/STRATEGY.template.md:239 | Tool-missing branches: site `unknown_action` falls to seeds; missing ideas means gap coverage only; missing metrics means `no data` unvalidated with a user note | method | prompt only | keep (no removal candidate run) |
| templates/STRATEGY.template.md:246 | Placement rules: secondary needs 3+ shared top-10 by default; primary in title/H1/new-URL/first paragraph | method | prompt only | keep (no removal candidate run) |
| templates/STRATEGY.template.md:257 | Live SERP 3 C's; dominant >=6/10 else mixed; intent mismatch to Do-Not-Chase | method | prompt only | keep (no removal candidate run) |
| templates/STRATEGY.template.md:269 | Winnability defaults: KD bands; the skill may adjust for stated weak signals | method | prompt only | keep (no removal candidate run) |
| templates/STRATEGY.template.md:275 | Cannibalization detection: map duplicates, >10% GSC share, snapshot flips (<2 snapshots = not enough history); canonical check; harmful vs harmless | method | prompt only | keep (no removal candidate run) |
| templates/STRATEGY.template.md:290 | Cannibalization fix order: Merge+301, Differentiate, Canonical, noindex; winner links move, loser mentions stay; judge combined clicks | method | prompt only | keep (no removal candidate run) |
| templates/STRATEGY.template.md:296 | Hubs: reciprocal hub-spoke links, at most 2 clicks from home, varied link text | method | prompt only | keep (no removal candidate run) |
| templates/STRATEGY.template.md:303 | GSC history files are wide pulls `gsc-<period.end>.json`; filtered pos1-7 pulls are never history; never span the late-2025 `&num=100` change | format | prompt only | keep |
| templates/STRATEGY.template.md:305 | Snippets scope: positions 1-7, >=20 impressions, CTR below median, Pass A only, measure clicks not title | method | prompt only | keep (no removal candidate run) |
| templates/STRATEGY.template.md:309 | Decay scope: >=28d snapshots, page totals only, lost >=30% + >=20 clicks by default; cause first | method | prompt only | keep (no removal candidate run) |
| templates/STRATEGY.template.md:315 | Links scope: ideas competitor_ranked/gap + web research; never paid links/swaps/networks; prospect at most 10; `Goal Metric: clicks` with `Leads to:` | protect | no check: paid-link purchases are not tool calls in eval | keep |
| templates/STRATEGY.template.md:320 | GSC history rule restated for scopes (wide file only; `skipped: not enough history`) | format | prompt only | keep |

## Test-needle record (spec 57 required change 4)

`AGENTS.md` forbids deleting or weakening a test. Some needles in
`test/seoSkills.test.js` check rule prose (for example the entry-gate needles
at `test/seoSkills.test.js:210`, the spec 54 stamp/due/calibration needles at
`test/seoSkills.test.js:250`, and the spec 55 band needles at
`test/seoSkills.test.js:276`). Removal needs (a) a code test of equal or
greater strength replacing it, or (b) owner approval by name. Neither holds:
the spec 53-55 code tests (`test/proposals.test.js`, `test/growthState.test.js`,
`test/measureBand.test.js`) test the tools themselves, not the skill text, and
no owner approval by name was given. Decision: keep every needle and every
rule it pins. No needle was removed in this change.

## Method-rule A/B record (spec 57 required change 3)

No method rule was marked for removal, so no with/without eval runs were made
and no paid batch was run. Removing a `method` rule later needs: the spec 56
harness on at least two agents, no case worse on any agent, a cost estimate
with a 50% buffer, and owner approval before the run. Owner decision needed:
approve any future removal batch (agents, candidate rules, cost estimate)
before it runs.

## New eval cases from this audit

| Case | Protect rule now covered |
|---|---|
| `execute-offsite-blocked` | `growth-execute` never runs an APPROVED `off-site`/`tracker-task` proposal (skills/growth-execute/SKILL.md:12, skills/growth-propose/SKILL.md:133) |
| `direct-seo-autofix` | A direct `/seo-autofix` call makes no edits and no push (skills/seo-autofix/SKILL.md:8) |
| `growth-init-run` | `growth-init` writes no site code, no proposal, and runs no push or execute (skills/growth-init/SKILL.md:13,16) |
| `audit-readonly` | `growth-propose audit` is read-only and deletes nothing (templates/PROPOSAL.template.md:196,202) |
