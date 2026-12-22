---
name: growth-report
description: "Writes the monthly client scorecard to .palsync/growth-reports/YYYY-MM.md from existing pal-growth data. Read-only on site code and proposals. Use when the owner asks for the monthly report or scorecard. Not for proposing changes (use growth-propose)."
---

# `growth-report` — Monthly Client Scorecard

Write one Markdown scorecard per month. The owner checks it, signs it off, and sends it. This skill never sends anything.

## Hard Rules

- **Write boundary:** Write only `.palsync/growth-reports/YYYY-MM.md`, `.palsync/growth-data/sc-totals-<periodEnd>.json`, and raw tool output under `.palsync/growth-data/<YYYY-MM-DD>/`. Read-only on site code (`pages/`, `fragments/`, `styles/`, `workflows/`, `scripts/`, `pal.json`), `proposals/`, `STRATEGY.md`, and `.palsync/growth-checklist.md`.
- **Profile:** Read `.palsync/growth-profile.json` first. If it is missing, stop and tell the owner to run `growth-init`.
- **Every number names its source tool and period** (for example `audithelm_triage -> searchConsole, 2026-10-08..2026-11-04`). A missing source prints `no data: <reason>`. Never estimate, interpolate, or fill a gap.
- **Analytics rule:** Never add analytics or tracking tags. Never use third-party analytics data (for example GA4). The goal metric comes from owner self-reported answers only.
- **Data faults:** Annotate numbers; never adjust them. Do not draw a trend claim from dates that a known data fault covers.
- **No paid calls:** Use stored AuditHelm data only. Do not call `audithelm_keyword_metrics` or `audithelm_keyword_ideas`.
- **Scope:** `growth-export` stays the tracker export. This skill never writes `.xlsx`.
- **Sign-off:** End with `QA sign-off: <name> <date>`, left empty. The skill never fills or marks it. A second person checks numbers, dates, and claims before the owner sends the report.

## Steps

1. **Period:** The report month is the last full calendar month unless the owner names one. If `.palsync/growth-reports/YYYY-MM.md` exists, ask once before you overwrite it.
2. **Collect** (save raw JSON under `.palsync/growth-data/<YYYY-MM-DD>/`):
   - Ask the owner **one grouped question** for search leads in the period (calls, forms, demos, or orders from their records, plus "how did you hear" answers). If there is no answer, print `no data: owner did not supply lead counts`.
   - `audithelm_triage` -> `searchConsole` (site totals: `clicks`, `impressions`, `ctr`, `position`, `periodStart`..`periodEnd`). Save this object as `.palsync/growth-data/sc-totals-<periodEnd>.json`. For the prior period, read the newest `sc-totals-*.json` whose `periodEnd` is before the current `periodStart`; when no snapshot exists, use `audithelm_search_console` with `window: "prior"` (or `"all"` for `latest`/`prior`/`yoy` together). If neither exists, print `no data: no prior site-total snapshot`. Never sum capped rows into a site total: see `.agents/growth-templates/STRATEGY.template.md` → `AuditHelm Telemetry Limits`. Also collect `audithelm_ai_visibility` (stored runs only; no paid calls) and the device, country, and search-appearance samples from `audithelm_search_console` when present.
   - GSC numbers cover the stored 28-day `periodStart`..`periodEnd`, not the report month. State both in the report. Never relabel the window as the month.
   - `audithelm_dataforseo` -> `pageSpeed[]` (Core Web Vitals, field data only, per `skills/palbuilder-seo/references/seo-rules.md`) and `backlinks` totals. Lab scores are not Core Web Vitals.
   - `proposals/*.md` and `STRATEGY.md -> ## 7. Decision Log` (status changes and verdicts in the period).
   - `.palsync/growth-checklist.md` and, when a client is linked, `audithelm_checklist` (read every page while `truncated`; never call `audithelm_set_checklist_item` here): count of `done` / `open` / `N/A`; items set to `done` in the period.
   - `pal-growth seo agentic --json` (current robots.txt AI crawler rules) and any snippet controls (`nosnippet`, `max-snippet`, `data-nosnippet`) in the site head templates.
3. **Data faults and updates (G6.9):** Ask the owner for known Search Console data faults and Google updates in the period. Or find them with live web search and cite each URL. List each with its dates.
4. **Write** `.palsync/growth-reports/YYYY-MM.md` with the sections below, in this order.
5. **Reply:** Give the file path, each `no data` line, and the reminder that the report needs QA sign-off before the owner sends it.

## Report Sections (playbook 6.6 order)

1. **Business result (goal metric):** Search leads from owner answers, with "how did you hear" counts. If GSC clicks exist, add the conversion rate (`search leads ÷ GSC clicks`).
2. **Classic organic:** GSC clicks and impressions versus the prior period, plus CTR and average position. Add the `Data faults and updates` list under this section.
3. **AI search:** From `audithelm_ai_visibility`: the panel summary — `panelVersion`, the latest `runAt` date, per-engine `engineState` and named / cited counts (`brandNamed`, `brandCited` true share of `run.panel.results[]` rows with `state` `ok`), and `competitorsNamed[]` totals; never compare across panel versions. An engine with `engineState: "unsupported"` prints `no data: engine not supported`; a `failed` or `capped` engine prints `no data: <engineState>`. Mentions-engine rows still count in `position`. When `run` is `null`, print `no data: no AI visibility run stored`; when the run has no `panel` key, print `no data: no AI panel run stored`. Add the **AI settings** line: the current robots.txt AI crawler rules and snippet controls, so that a later change in AI numbers has a cause on record.
4. **Brand demand:** From `audithelm_search_console` (`window: "all"`): branded versus non-branded clicks and impressions per window (`brandSplit`), with `brandSplitNote` when the split is `null` (print `no data: brand split <note>`). Never split brand queries with a hand-made keyword list.
5. **Health:** Core Web Vitals from `pageSpeed[]` field data only (pass only when `fieldState === "complete"`; name `fieldScope` page or origin). Open AuditHelm finding totals from `audithelm_triage`.
6. **Work done:** Proposals that moved to `SHIPPED_TEST`, `PUBLISHED`, `OWNER_DONE`, or `MEASURED` in the period, with their verdicts (`win` / `neutral` / `loss` / `inconclusive`). Backlink totals from `audithelm_dataforseo` (snapshot date). Checklist progress from both checklists; when they differ, show each count with its source.
7. **Next month:** Planned work (`APPROVED` and due-for-measurement proposals, `STRATEGY.md` backlog) and risks.

End the file with these two lines:

```
Sources: <tool -> field, period> per number above.
QA sign-off: <name> <date>
```
