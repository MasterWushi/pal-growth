# Request — SEO checklist in AuditHelm, Project Tracker download, and StatZ connection

Status: proposed (not approved). Date: 2026-12-10.
Audience: the owner, Howard (StatZ), and the agent that builds AuditHelm features in `Audithelm-V1`. The section names match an AuditHelm `GOAL.md` (`Outcome`, `Acceptance checks`, `Fixed contracts`, `Constraints`, `Decisions (Owner)`, `Non-goals`, `Blockers`), so the AuditHelm agent can copy this file to `docs/specs/playbook/` and fill the open items.

## The request (from the owner)

> Let's incorporate the SEO checklist into Audit Helm. Include the ability to download the checklist for import into Project Tracker. This download screen would need to ask for required information such as the phase, module, and assignee.
>
> Howard is working on StatZ integration with Esign Express. It will be one of the analytics sources we'll use for Esign Express, Nimblewire, CloudPiston, and ContractPal websites. We should also integrate a tunnel to Audit Helm so it can report key information to it.

This request has two parts. Part A (checklist and download) can start now. Part B (StatZ) needs answers from Howard first (see `Blockers`).

## Links to the needed material

Local-only means the file is on the build machine only. AuditHelm-V1 has no git remote, and `seo-playbook/` is not in git. Send those files as attachments to a reader on another machine.

### SEO checklist (source of the items)

| Material | Link | Note |
| --- | --- | --- |
| SEO playbook (full text, Part 5 is the checklist) | [SEO-Playbook-Official.md](/home/wushi/Projects/pal-growth/seo-playbook/SEO-Playbook-Official.md), [SEO-Playbook-Official.docx](/home/wushi/Projects/pal-growth/seo-playbook/SEO-Playbook-Official.docx) | Local-only. Each item has a "Done when" test. |
| Checklist template (source of truth for the 140 item IDs) | [templates/CHECKLIST.template.md](https://github.com/MasterWushi/pal-growth/blob/master/templates/CHECKLIST.template.md) | IDs `G0.1`-`G6.9`, `M*`, `Q*`, Appendix A `N-*`. Sections: Phase A Stages 0-6, Phase B monthly, Phase C quarterly, Appendix A.1-A.8. |
| Checklist spec (rules for status, evidence, who ticks what) | [specs/43-playbook-checklist.md](https://github.com/MasterWushi/pal-growth/blob/master/specs/43-playbook-checklist.md) | `Status` is `open`, `done`, or `N/A`. `done` needs evidence and a date. |
| Existing AuditHelm data brief for the playbook | [specs/AUDITHELM_PLAYBOOK_BRIEF.md](https://github.com/MasterWushi/pal-growth/blob/master/specs/AUDITHELM_PLAYBOOK_BRIEF.md), [specs/AUDITHELM_CONTRACT.md](https://github.com/MasterWushi/pal-growth/blob/master/specs/AUDITHELM_CONTRACT.md) | Agent API rules (paging, error codes, activity log) that new actions must follow. |

### Project Tracker import format

| Material | Link | Note |
| --- | --- | --- |
| Project Tracker import template (`.xlsx`) | [tracker template](/home/wushi/.t3/userdata/attachments/c857d07d-03d0-4a05-bf45-6cf9d02990b9-aaacaee2-a8e6-423a-bf32-d535ba9737e7-xlsx.xlsx) | Local-only. Column rules are copied in `Fixed contracts` below. |
| Current exporter in pal-growth (proposals to tracker) | [skills/growth-export/SKILL.md](https://github.com/MasterWushi/pal-growth/blob/master/skills/growth-export/SKILL.md) | Same sheet format. It asks for `Phase` and `Module`, and leaves `Assigned` blank. |

### AuditHelm (where the work goes)

All paths are under `/home/wushi/Projects/PalBuilder/Audithelm-V1/` and are local-only.

| Material | Link |
| --- | --- |
| Master plan and product rules | [AUDITHELM-V1-MASTER.md](/home/wushi/Projects/PalBuilder/Audithelm-V1/AUDITHELM-V1-MASTER.md) |
| Release plan (current scope, wins over the master plan) | [docs/AUDITHELM_RELEASE_PLAN.md](/home/wushi/Projects/PalBuilder/Audithelm-V1/docs/AUDITHELM_RELEASE_PLAN.md) |
| Requirements master list | [docs/REQUIREMENTS-MASTER-LIST.md](/home/wushi/Projects/PalBuilder/Audithelm-V1/docs/REQUIREMENTS-MASTER-LIST.md) |
| Pal map (files, features, history) | [MAP.md](/home/wushi/Projects/PalBuilder/Audithelm-V1/MAP.md) |
| Design system and screen mockups | [DESIGN_SYSTEM.md](/home/wushi/Projects/PalBuilder/Audithelm-V1/DESIGN_SYSTEM.md), [docs/audithelm-design/](/home/wushi/Projects/PalBuilder/Audithelm-V1/docs/audithelm-design/index.html) |
| How to write a goal (format and archive rules) | [GOAL.md](/home/wushi/Projects/PalBuilder/Audithelm-V1/GOAL.md), [docs/specs/README.md](/home/wushi/Projects/PalBuilder/Audithelm-V1/docs/specs/README.md), [docs/specs/playbook/README.md](/home/wushi/Projects/PalBuilder/Audithelm-V1/docs/specs/playbook/README.md) |
| Existing file download pattern (PDF) | [fragments/report.html:28](/home/wushi/Projects/PalBuilder/Audithelm-V1/fragments/report.html:28) (`<c:download>`), [workflows/console.js:305](/home/wushi/Projects/PalBuilder/Audithelm-V1/workflows/console.js:305) (action route), [workflows/libs/console/reports.js:1231](/home/wushi/Projects/PalBuilder/Audithelm-V1/workflows/libs/console/reports.js:1231) (`downloadReportPdf`, `c.createDownloadResponse()`) |
| Existing inbound webservice (agent API, type 12) | [workflows/api.js:20](/home/wushi/Projects/PalBuilder/Audithelm-V1/workflows/api.js:20) |
| Client identity (`clientId`, `workspaceId`, `rootUrl`, `host`) | [datasets/clients.json](/home/wushi/Projects/PalBuilder/Audithelm-V1/datasets/clients.json) |
| Per-client analytics datasets to copy (GSC) | [datasets/gscAggregates.json](/home/wushi/Projects/PalBuilder/Audithelm-V1/datasets/gscAggregates.json), [datasets/gscDailyRows.json](/home/wushi/Projects/PalBuilder/Audithelm-V1/datasets/gscDailyRows.json) |
| PalBuilder tunnel reference (type 15) | [.claude/skills/palbuilder-workflow/references/tunnel.md](/home/wushi/Projects/PalBuilder/Audithelm-V1/.claude/skills/palbuilder-workflow/references/tunnel.md) |
| PalBuilder webservice reference (types 5, 12, 14) | [.claude/skills/palbuilder-workflow/references/webservices.md](/home/wushi/Projects/PalBuilder/Audithelm-V1/.claude/skills/palbuilder-workflow/references/webservices.md) |

### Analytics rule (pal-growth side)

| Material | Link |
| --- | --- |
| Analytics rule: use the first-party source only after its contract is recorded | [MASTER_PLAN.md:38](https://github.com/MasterWushi/pal-growth/blob/master/MASTER_PLAN.md), [AGENTS.md](https://github.com/MasterWushi/pal-growth/blob/master/AGENTS.md) (`Telemetry, profile & analytics limits`) |

### StatZ

Not found. No StatZ document, spec, or API exists in AuditHelm-V1, pal-growth, or the site pals. Howard must supply it (see `Blockers`).

## What exists today

- AuditHelm has no checklist. It has an audit-rule registry (`datasets/requirements.json`), but no store for the playbook items `G0.1`...`Q*`.
- pal-growth keeps checklist state per workspace in `.palsync/growth-checklist.md`. Its skills tick items with evidence.
- AuditHelm downloads only PDF reports and ZIP backups. It has no CSV or XLSX download.
- AuditHelm has no tunnel (`pal.json` has workflow types 4, 7, 9, 11, 12 only). It has one inbound webservice: the agent API (type 12, `apiKey`).
- AuditHelm stores each analytics source per client, keyed by `clientId` and `workspaceId` (GSC, DataForSEO, AI visibility, PageSpeed).

## Outcome

1. **Part A.** An AuditHelm user opens a client, sees the SEO checklist for that client, and downloads it as a Project Tracker import file. The download screen asks for `Phase`, `Module`, and `Assignee` first.
2. **Part B.** StatZ sends key analytics numbers for Esign Express, Nimblewire, CloudPiston, and ContractPal into AuditHelm. AuditHelm stores them per client and shows them next to GSC data. The pal-growth agent can read them through the agent API.

## Acceptance checks

### Part A — checklist and download

1. A client page shows the checklist: one row per item, grouped by section, with `ID`, `Item`, `Status`, `Evidence`, and `Date`.
2. The item IDs and titles equal `templates/CHECKLIST.template.md` (140 items today). A test fails when the two sets differ.
3. The list keeps Phase A, Phase B, Phase C, and only the Appendix A section for the client `checklistType` (plus A.7 when `multiRegion` is yes). A client with an empty `checklistType` sees all Appendix A sections and a notice.
4. A user sets an item to `done` only with evidence text, or on an owner-only item. An item set to `N/A` needs a reason. Each write stores `updatedBy` and `source` (`user` or `agent`).
5. A write with an old `rev` is refused with a conflict error that returns the current row. The agent shows both values to the owner and writes the owner's choice. Each write and each conflict goes to the activity log.
6. A "Download for Project Tracker" button opens a screen with three required fields: `Phase`, `Module`, `Assignee`. The screen remembers the last values for the client. The screen also has a filter: open items only (default) or all items.
7. The download is refused, with a clear message, when a required field is empty or too long (`Phase` and `Module` max 50, `Assignee` max 60).
8. The file is `.xlsx` and has a first sheet named `Issues` with the exact header row of the tracker template. One row is written for each selected checklist item. Every row has `Type` = `Improvement`. `Estimate` is the item `estimateHours` for the client (decimal, for example 1.5).
9. A second download for the same client and `Phase` does not lose cycle items. The tracker skips a row when the same `Name` exists in the same `Phase`, so each `Name` carries the client host, the item ID, and the period for `M*` and `Q*` items. `M*` and `Q*` items have one row for each period. A period reset adds a new `open` row and needs no approval.
10. **Spike (first task).** A one-row `.xlsx` is built and pushed. Route A is `c.createFileBuffer("zip")` with hand-built XML parts. Route B is a CSV file converted with `toExcelFile()`. The owner imports it into Project Tracker. If both routes fail, the build stops. There is no CSV fallback.
11. The file imports into Project Tracker with zero skipped rows on a first import. Proof: a screenshot or the import result from the owner.

### Part B — StatZ connection

10. StatZ sends a test payload for one site, and AuditHelm stores it for the matching client.
11. A payload for an unknown site, or with a bad credential, is refused and logged in the activity log. Nothing is stored.
12. The client page shows the latest StatZ period and its numbers.
13. A new agent API action returns the StatZ rows with `period{start,end}`, paging (`offset`, `limit`, `total`, `truncated`), and the standard error codes.

## Fixed contracts

### Project Tracker import sheet (from the tracker template)

Only the first sheet (`Issues`) is imported.

| Column | Required | Rule | Max length | Value from the checklist |
| --- | --- | --- | --- | --- |
| `Name` | Yes | A row is skipped if an issue with the same name exists in that phase. | 200 | `<host> <ID>: <Item>`, plus ` (<period>)` for `M*` and `Q*` items. |
| `Phase` | Yes | Must match an existing phase name. | 50 | Download screen. |
| `Type` | Yes | One of `Feature`, `Suggestion`, `Improvement`, `Bug`, `Support Ticket`. | 20 | Open item (see `Decisions (Owner)`). Never `Support Ticket`. |
| `Module` | Yes | Must match an existing module. | 50 | Download screen. |
| `Assigned` | No | Must match a user's full name. | 60 | Download screen (`Assignee`). |
| `Estimate` | No | Numeric hours. Defaults to 0. | 8,2 | Blank unless the owner sets a rule. |
| `Link` | No | A website link. | — | Blank, or a link to the client checklist in AuditHelm. |
| `Story` | No | Story text. | 2000 | Why the item matters, from the playbook. |
| `Implementation` | No | Implementation notes. | 2000 | The playbook "Done when" test and steps for the item. |

### Checklist item IDs

The IDs come unchanged from `templates/CHECKLIST.template.md`. Pattern: `^(G[0-6]\.[0-9]+|M[0-9]+|Q[0-9]+|N-[A-Z]+[0-9]+)$`. Do not rename or renumber an ID, because pal-growth and its tests use them.

## Constraints

- Follow the AuditHelm agent API rules in `AUDITHELM_PLAYBOOK_BRIEF.md`: add fields, never rename them; page lists; log each call; no silent caps.
- The StatZ connection receives data only. AuditHelm adds no tracking tags or scripts to any site.
- Never store a StatZ secret in a dataset in plain text. Use the same key-hash pattern as the agent API.
- Visual changes follow `DESIGN_SYSTEM.md` and the mockups in `docs/audithelm-design/`.

## Decisions (Owner)

Part A decisions are answered (owner, 2026-12-10). Part B decisions are not recorded yet.

1. **Which store owns checklist status?** Answered: AuditHelm owns `Status`, `Evidence`, `Date`, `updatedBy`, `source`, and `rev`. Both the AuditHelm UI and the agent API write. A write with an old `rev` is refused. The agent shows the conflict to the owner, and the owner chooses. `.palsync/growth-checklist.md` becomes a cache.
2. **Which tracker `Type` does a checklist item get?** Answered: `Improvement` for all items. The `Bug` exception is out of the first build.
3. **Which items go in the download?** Answered: open items only by default, with an option for all items.
4. **`Assignee`, `Phase`, `Module` input.** Answered: free text with the column limits. The screen remembers the last values for the client.
5. **`Estimate`.** Answered: hours as a decimal (1.5 is one hour and a half). Each item has a default `estimateHours`, and a user can edit it for a client. The first defaults, accepted by the owner, are in [AUDITHELM_CHECKLIST_ESTIMATES.md](AUDITHELM_CHECKLIST_ESTIMATES.md) (a rule plus all 140 items).
6. **Client fields.** Answered: add `checklistType` (A.1-A.6 and A.8 sections, set in onboarding and in settings, defaults from `businessProfile` only when the profile is `local`) and `multiRegion` (yes/no, adds A.7). Do not reuse `businessProfile`, because other checks use it.
7. **File format.** Answered: `.xlsx` only, with no CSV fallback. A spike runs first (acceptance check 10).

## Non-goals

- No direct API push into Project Tracker. The user downloads and imports the file by hand.
- No analytics tags, GA4, or third-party analytics in AuditHelm or on the sites.
- No change to the existing audit rules or reports.

## Blockers

| # | Blocker | Who answers |
| --- | --- | --- |
| B1 | **Tunnel or webservice.** A PalBuilder tunnel (type 15) connects two CloudPiston pals only (`tunnel.md`). If StatZ is a CloudPiston pal, use a tunnel. If StatZ runs outside CloudPiston, use an inbound webservice (type 12, like `workflows/api.js`). | Howard |
| B2 | **What "key information" means.** The metric list (for example visits, conversions, sources, pages), the period (daily or monthly), and the unit of each number. No StatZ material exists today. | Howard, owner |
| B3 | **Site key.** How StatZ names each site (host, site ID), so AuditHelm can match it to a `clientId`. The `clientId` of each of the four sites must come from the deployed AuditHelm, because the nimblewire.com and contractpal.com QA clients were deleted after the spot checks. | Howard, AuditHelm builder |
| B4 | **Push or pull.** Does StatZ send data on a schedule, or does AuditHelm ask for it? | Howard |
| B5 | **File format.** The file must be `.xlsx` (owner decision). AuditHelm workflows run in a restricted engine, and today they make only PDF and ZIP files. The spike (acceptance check 10) proves that AuditHelm can write `.xlsx`. There is no CSV fallback. | AuditHelm builder, owner (import test) |
| B6 | **Data contract record.** The pal-growth analytics rule allows StatZ data only after its contract is recorded. Record the StatZ payload contract in `specs/AUDITHELM_CONTRACT.md` when B1-B4 are answered. | Owner |

## Notes

- Suggested order: Part A first (no outside dependency), then Part B after B1-B4 are answered.
- pal-growth changes that follow from this request (new `audithelm_*` checklist and StatZ tools, a `growth-checklist` sync) are a separate pal-growth spec. They are not part of this request.
