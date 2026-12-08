---
name: growth-export
description: Exports DRAFT proposals to an Excel file in the project tracker import format (Issues sheet). Read-only on proposals and site code. Use when the owner wants to upload proposals to the tracker.
---

# `growth-export` — Proposals to Tracker Import Sheet

Write one `.xlsx` file the owner uploads to the project tracker. The tracker calls proposals "issues".

## Hard Rules

- Read-only on `proposals/`, `STRATEGY.md`, and site code. Write only `.palsync/growth-data/exports/issues-<YYYY-MM-DD>.xlsx` (and a temporary venv outside the repo).
- Export only proposals with `- **Status:** DRAFT` and no `Project Tracker ID` value (`TBD` or blank counts as none). Skip all other proposals and say how many you skipped.
- Never write back to a proposal. The owner fills `Project Tracker ID` by hand after upload.
- Never invent data. Use only text from the proposal file.

## Steps

1. List `proposals/NNN-*.md` that match the export rule. If none match, say so and stop.
2. Ask the owner for `Phase` and `Module` in one message. Both must match names that already exist in the tracker. Ask on every run. Never store them.
3. Build one row per proposal with the mapping below.
4. Create a venv outside the repo (`python3 -m venv "$(mktemp -d)/v"`), then `pip install -q openpyxl`. Write the file with `openpyxl`.
5. Validate: columns, `Name` <= 200, `Type` in the allowed list, no duplicate `Name`. Report the file path, the row count, the skipped count, and each truncated field.

## Sheet Format (match the tracker template exactly)

- Sheet 1 is named `Issues`. Header row: `Name`, `Phase`, `Type`, `Module`, `Assigned`, `Estimate`, `Link`, `Story`, `Implementation`.
- Sheet 2 is named `Instructions`. Copy the text from the tracker template, or write a short note. The tracker imports only the first sheet.

| Column | Value |
| --- | --- |
| `Name` | `NNN: <title from the proposal heading>`. Maximum 200 characters. The tracker skips a row when the same `Name` exists in the same `Phase`. |
| `Phase` | Owner answer (max 50). |
| `Type` | See Type map. |
| `Module` | Owner answer (max 50). |
| `Assigned` | Blank. |
| `Estimate` | Hours from `Effort`. See Estimate map. Numeric. |
| `Link` | Blank. |
| `Story` | The problem. Build it from `## Summary` only: start with one "As a business owner I want ..." sentence, then the `## Summary` text. Do not include file paths, internal IDs, or tool names. If an old proposal has no `## Summary`, build `Story` from `## Problem & Evidence`, remove file paths and tool names, and list the proposal id in the report as `no Summary`. Maximum 2000 characters. |
| `Implementation` | The fix instructions. Build it from `## Proposed Change` plus `## Builder Notes` (Pass A, B, C), `Scoped Files`, and the verification gates. For `off-site` or `tracker-task`, use `Owner steps`. End with `Source: proposals/NNN-<slug>.md`. Maximum 2000 characters. |

## Type Map

- Fixing something that exists and is broken (a `tech-seo` proposal that has an `AuditHelm Finding`): `Bug`.
- Adding something new (`new-page`): `Feature`.
- Improving something that exists (`template-update`, `tier1-page-optimize`, `tier2-page-refresh`, `cro-update`, and `tech-seo` with no finding): `Improvement`.
- `off-site`: `Suggestion`.
- `tracker-task`: use the proposal's `- **Tracker Type:**` value (must be in the tracker's allowed `Type` list).
- Never use `Support Ticket`.

## Estimate Map

Read `Effort` from the `Score` line. Estimate is in hours.

| Effort | Hours |
| --- | --- |
| 1 | 0.17 (10 min) |
| 2 | 0.33 (20 min) |
| 3 | 0.5 (30 min) |
| 4 | 0.75 (45 min) |
| 5 | 1 (60 min) |

If `Effort` is missing, leave `Estimate` blank.

## Truncation

If `Story` is over 2000 characters, cut at a sentence end below 1980 characters, then add ` [more in the proposal]`. If `Implementation` is over 2000 characters, cut at a sentence end at or below 2000 minus the suffix length, then add ` [see proposals/NNN-<slug>.md]`. List the row in the report.

## Output Contract

Reply in this order: the file path, a table of exported rows (`Name`, `Type`, `Estimate`), the skipped, truncated, and `no Summary` counts (with proposal ids), and one line: upload the file in the tracker, then fill `Project Tracker ID` in each proposal.
