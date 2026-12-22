# SEO operating rules (AuditHelm + PalSync)

Shared by `seo-fix`, `seo-geo`, `seo-verify`, `seo-autofix`, and `growth-propose`. One site per
workspace: the site is this pal, and AuditHelm uses the client linked in `.palsync/audithelm.json`.

## Site files

- `.palsync/seo-context.md`: the positioning brief. Read it before you propose content. Its rules win
  over generic SEO advice.
- `.palsync/seo-baseline.json`: the SEO drift baseline.
- `.palsync/seo-reports/YYYY-MM-DD-<skill>.md`: dated reports (today's date).

## Linked-site check (first step of every SEO skill)

Run `pal-growth audithelm status --json`. If `configured` is false or `linkedClientId` is null, stop and
tell the user to run `/audithelm-init`. Do not guess a clientId.

## Tools

- **MCP (`pal-growth` server):** `audithelm_clients`, `audithelm_triage {all?}`,
  `audithelm_striking_distance {minImpressions?=100, minPos?=8, maxPos?=20}`, `audithelm_crawl_pages`,
  `audithelm_dataforseo`, `audithelm_reports`, `audithelm_search_console {window?}`, `audithelm_gsc_daily {start, end, offset?, limit?}`,
  `audithelm_index_status {offset?, limit?}`, `audithelm_ai_visibility {month?, panelVersion?, offset?, limit?}`,
  `audithelm_backlinks {mode?, limit?, refresh?}` (paid on a cache miss or with `refresh: true`: paid-call cost: see `.agents/growth-templates/STRATEGY.template.md` → `Keyword Discovery Reference` (Cost rule)), `audithelm_keyword_metrics {keywords, location?, language?, refresh?}`,
  `audithelm_keyword_ideas {mode, seeds?, domain?, competitorDomain?, location?, language?, limit?, minVolume?, refresh?}`
  (`seeds`: `seeds` 1-20; `site`: optional `domain`, default client; `competitor_ranked`: `domain` = competitor host, required;
  `gap`: `competitorDomain` = competitor host, required),
  `audithelm_update_finding {findingId, status?, assignee?, note?, dismissReason?, proposalId}` (Required `proposalId`: the MCP tool refuses a call without it),
  `audithelm_recheck`, and the fix-data reads `audithelm_link_checks {brokenOnly?=true}`,
  `audithelm_page_facts {url?}`, `audithelm_requirements {reqIds?}`,
  the checklist tools `audithelm_checklist {itemId?, period?, offset?, limit?}` and
  `audithelm_set_checklist_item {itemId, period?, status, evidence?, notes?, rev}` (omitted `evidence` clears it, omitted `notes` stay), and the target keyword tools
  `audithelm_target_keywords {status?, offset?, limit?}`, `audithelm_add_target_keyword {phrase}`,
  `audithelm_set_target_keyword_status {id, from, to}`, `audithelm_set_keyword_topics {topics}`. Omit `clientId`: the tools use
  the linked client.
- **CLI fallback** (when the tools are not listed): `pal-growth audithelm clients|triage|striking-distance|crawl-pages|dataforseo|keyword-metrics|keyword-ideas|recheck|link-checks|page-facts|requirements|reports|search-console|gsc-daily|index-status|ai-visibility|backlinks|checklist|target-keywords --json` (`gsc-daily` also needs `--start <yyyy-MM-dd> --end <yyyy-MM-dd>`)
  and `pal-growth audithelm update-finding <findingId> [--status <s>] [--assignee <profileId>] [--note <text>] [--dismiss-reason <text>] [--proposal NNN] --json` (agents always pass `--proposal NNN`; the flag stays optional only for the owner's own CLI calls).
- **Local checks:** `pal-growth seo lint --dir . [--domain <host>] --json`, `pal-growth seo schema --dir . --json`,
  `pal-growth seo agentic --dir . --json`, and
  `pal-growth seo drift --diff|--snapshot --baseline .palsync/seo-baseline.json --dir . --json`.
- `audithelm_update_finding` and `audithelm_recheck` change live AuditHelm state. `audithelm_recheck`
  queues a paid check and has one consent point, stated here: ask the user once per run, before the first recheck, and name the paid
  check. The first skill that needs a recheck asks: `seo-autofix` step 1 (no check, or a check older than
  7 days), else `seo-verify` step 3 after the push. That one answer covers every recheck in the run; on
  `no`, skip the recheck and report it. Run them only in the skill that calls for them. `audithelm_update_finding` runs only inside a `growth-execute`
  run, only for finding ids named in the proposal's `- **AuditHelm Finding:**`, never `Dismissed` or
  `Resolved` (`In progress` plus notes only; AuditHelm recheck resolves), always passing `proposalId`
  inside that run (the tool refuses out-of-scope writes). `growth-propose` never calls it.
- `audithelm_add_target_keyword`, `audithelm_set_target_keyword_status`, and `audithelm_set_keyword_topics` also change live AuditHelm state. Call them only when the owner asks for that
  change in the current conversation, never as a side effect of a skill. They need no proposal: they change
  AuditHelm settings, not site code. Read first, and pass the `from` that you read. On `conflict`,
  show the current keyword and let the owner decide; never retry automatically.
- `audithelm_set_checklist_item` also changes live AuditHelm state, but the owner gives standing permission for it
  during Playbook work: see `## AuditHelm Playbook checklist`.
- Target keywords: approved keywords feed the monthly AI check (maximum 10, of which 3 for ChatGPT), so a
  change usually has an effect at the next monthly run. The target keyword tools are free, unlike
  `audithelm_keyword_metrics` and `audithelm_keyword_ideas`.

## AuditHelm Playbook checklist

The client's Playbook checklist is in AuditHelm (console: client > To do > Playbook). Keep it current.

1. **Read first.** At the start of growth or SEO work, call `audithelm_checklist` and read every page of results
   (`truncated`). Use it to find the next open steps. `itemId` returns one item with its `doneWhen` test.
2. **Update often.** The owner gives standing permission: do not ask again, and no proposal is needed. Update an item as
   soon as its step is finished or a new fact appears, not at the end of the session. If a fact shows that a `done` item
   no longer passes, set it back to `open` and write the reason in `notes`.
3. **Status and evidence.** Set `done` only with proof of every part of `doneWhen`: a tool result, a file path, a URL, or
   an owner answer, with the date. Never mark from inspection alone. `N/A` needs the reason in `evidence`. If a part is
   missing, keep `open` and write in `notes` what is missing.
4. **Owner items.** Never set an item with `ownerOnly` to `done`, and never write a confirmation that the owner did not
   give. Tell the owner what to confirm.
5. **Notes.** Write the information that the step asks for. Example for G0.1: business type, sales motion, primary
   conversion, and market. `notes` replaces the stored text: read it, merge your text, then write. Keep what others
   wrote. The maximum is 5000 characters; link a large file. When AuditHelm has a field for the fact (for example the
   business type in Settings), use that field; if you cannot write it, tell the owner. Never store passwords or keys.
6. **Write rules.** Read the item immediately before each write and pass its `rev` (and `period` for a repeating item).
   An omitted `evidence` clears the stored evidence, so a notes-only write sends the current `status` and `evidence`
   again. On `conflict`, show the current item and let the owner decide; never retry automatically.
7. **Two checklists.** `.palsync/growth-checklist.md` is a separate workspace copy. No tool copies one to the other.
   When you change the status or evidence of an item in one, change the same item ID in the other in the same step,
   if it exists there. The workspace copy has no notes. If they
   disagree, do not copy a status across without its proof; report the difference. Do not merge or delete either one.
8. **Limits.** `growth-propose`, `growth-report`, and `growth-export` only read the checklist. They name the items to
   update in their reply. If AuditHelm is not configured or this workspace has no linked client, say so and use the
   workspace file only.

## Rule 1: fix-forward diff gating

Never auto-push or bulk-edit a live PalBuilder site. `seo-fix` and `seo-autofix` run only inside a
`growth-execute` run for one proposal whose `**Status:**` is `APPROVED`: their scope is that
proposal's Pass A and its `Scoped Files`. Called any other way, they make no edits and no push and
send the owner to `/growth-propose`, then approval, then `/growth-execute`. `growth-execute` owns
the backup, the gates, the single test-instance push, and `SHIPPED_TEST` status; the sub-skills do
the edits and their checks and return to `growth-execute` (no double push). Inside that scope, one
exception: items in the AUTO class of
`seo-autofix-classes.md` may be fixed and pushed without per-diff approval when all local checks
(`seo lint`, `seo schema`, `seo drift --diff`, and `seo agentic` when relevant) pass. Every other
change still needs explicit approval. Before any other `pal_push` / `palsync push`, show each change as:

```
FILE: <path in this pal>
ISSUE: <AuditHelm findingId / GSC row / check rule>
PROPOSED DIFF: <unified diff>
WHY: <one sentence>
```

Then stop and wait for explicit approval of that diff. Approval covers only the diffs shown. One site
per push.

## Rule 2: 4-field recommendation rubric

Every proposed SEO change states all four fields. A recommendation without them is not ready.

- **Observation:** the AuditHelm or GSC evidence (findingId, rule id, query + impressions + position, crawl row).
- **Dependency:** what this change unblocks, or what must land first.
- **Failure check:** how we verify nothing broke (`seo lint`/`schema`/`drift --diff` result, recheck rule state).
- **Leading indicator:** the first metric that should move (impressions, CTR, position, rule pass) and when to look.

## Rule 3: tool and data rules

- Run `seo lint`, `seo schema`, and `seo drift --diff` (and `seo agentic` for robots/llms changes)
  before every push. Errors block the push. The checks report `${...}` values and `<c:fragment>`
  includes as **dynamic**, not missing. Do not "fix" a dynamic value.
- Never add `aggregateRating` or `review` to `SoftwareApplication` JSON-LD unless real ratings are
  visibly rendered on that page. If they are not, omit the properties.
- `audithelm_dataforseo`: trust `labScore` only when `labState === "complete"`. While `labState` is
  `"pending"`, `labScore` is `0` or empty and means nothing; say "lab pending".
- Core Web Vitals pass/fail uses **field data only** (`audithelm_dataforseo` -> `pageSpeed[]`): trust
  `lcpMs`, `inpMs`, `cls` and their ratings only when `fieldState === "complete"`. Pass = LCP <= 2500 ms,
  INP <= 200 ms, CLS <= 0.1 (p75). `fieldScope: "origin"` is whole-site data, not that URL; say so.
  `nodata` means too few Chrome visitors; say "no field data". Field rows cover the root plus up to 5 top
  pages. Lab scores (`labScore`, `pal-growth seo-audit` Lighthouse) are diagnostics and regression checks,
  never a CWV pass.
- `audithelm_update_finding` errors: pal-growth rejects an invalid `status`, or `Dismissed` without
  `dismissReason`, locally as `invalid_input` (nothing is sent). AuditHelm itself answers
  `unknown_action` for an invalid assignee, a value it rejects, or an internal failure. Valid statuses:
  `Open`, `In progress`, `Awaiting client`, `Awaiting platform`, `Resolved`, `Dismissed`.
- `audithelm_striking_distance`:
  - `groupedByPage: true` → `pages[]` each has `page` (exact URL), `upsideClicks`, and `queries[]`.
    Flag every query that appears under 2 or more URLs as **keyword cannibalization**, with each URL,
    position, and impressions.
  - `groupedByPage: false` → older data or a CSV import. The `pages[]` / `queries[]` lists are not
    paired. Do not infer which page ranks for a query, and do not claim cannibalization.
  - Upside = impressions × 0.10 − clicks. It is an estimate from a sample, not the full property.
- `audithelm_recheck` returns `state: "already_running"` when a check runs. That is not an error.

## Drift guard (pre-push)

1. Run `seo drift --diff` (`pal-growth seo drift --diff --baseline .palsync/seo-baseline.json --dir . --json`; it exits 1 on any change). Drift rows caused by your own intended edit do not block: review them. Block only on drift rows you did not intend (for example lost JSON-LD, title, canonical, or robots on pages you did not touch). If it reports `baselineMissing` or `baselineInvalid`, stop: a snapshot is
   needed first (`/audithelm-init` creates it). Never snapshot to clear a pre-push diff.
2. Mark every `added`, `removed`, and `changed` route, and `robotsChanged`, EXPECTED (matches an
   approved diff) or UNEXPECTED.
3. An UNEXPECTED change to a title, canonical, H1, robots, or JSON-LD type is a **BLOCK**.
4. Report verdict `PASS` or `BLOCK` and a route / field / before / after / EXPECTED|UNEXPECTED table.

Snapshot (`seo drift --snapshot`) only after an approved push is done, in `seo-verify`.

## Content and evidence rules

- Never invent customers, numbers, certifications, ratings, or quotes. Mark unknown facts `TODO_FACT`.
- JSON-LD describes only what the page visibly shows: FAQPage text matches visible text,
  BreadcrumbList matches the real URL hierarchy, Organization `sameAs`/`logo`/`url` are real live values.
- IndexNow (`pal-growth seo indexnow`) is an external write: submit only changed URLs after an owner-approved production publish, never a test instance.
- Do not stuff keywords. Proposals stay in line with `.palsync/seo-context.md`.
- SEO skills propose and check. Only an explicit user approval leads to a push, except AUTO-class
  fixes inside a `growth-execute` run for an APPROVED proposal (Rule 1).
