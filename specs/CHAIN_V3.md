# Spec Chain v3 (Specs 16–26): Evidence Realignment

This runbook drives specs `16` to `26`. Use the **Run protocol**, **Handoff**, and **Guardrails** in `specs/CHAIN.md` unchanged. Read `AGENTS.md`, `specs/manifest.json`, `specs/EVIDENCE_V3.md`, and your spec before you change anything.

## Why v3 exists

An audit and web research on 2026-12-05 (`specs/EVIDENCE_V3.md`) found that pal-growth assumes a local service business, pulls data it does not use, ranks work by keyword volume, gives design polish more weight than the evidence supports, and never measures results. Its main use is B2B SaaS, and it must work for any company type.

## v3 goals

1. **Ask the business type first.** No skill recommends anything before a confirmed business profile exists.
2. **Recommend from evidence.** Each business type has a playbook with cited sources. Load only the matching section.
3. **Use the data that is pulled,** or stop pulling it.
4. **Score and forecast each proposal,** then measure it after publish. Write learnings only from measured results.
5. **Keep context small.** Process bulk data in files. Save progress after each step.

## Canonical rule text (copy exactly where a spec says "canonical")

**Business profile rule.** Before any recommendation, read `.palsync/growth-profile.json`. If it is missing, ask the owner once for business type, sales motion, primary conversion, and market, write the file, and continue. The owner can change it at any time; re-read it on each run. Load only the matching section of `.agents/growth-templates/PLAYBOOKS.md`.

**Analytics rule.** Never add analytics or tracking tags or tools. Do not use third-party analytics data (for example GA4). The owner is building a first-party analytics source; use it only after its contract is recorded and the owner has configured it. Until then, measure with AuditHelm GSC, AuditHelm AI visibility data, and self-reported attribution answers the owner supplies, and state the gap. Never install or reference `ab-testing` or `conversion-tracking`.

**Measurement rule.** Every proposal carries a forecast and a success metric. `growth-measure` compares results after publish. `## Tested Learnings` holds only measured verdicts.

## Profile file (`.palsync/growth-profile.json`)

```json
{"version":1,
 "businessType":"b2b-saas",
 "salesMotion":"sales-led",
 "primaryConversion":"book-demo",
 "market":{"level":"country","value":"United States"},
 "dealSize":"unknown",
 "confirmedAt":"YYYY-MM-DD"}
```

- `businessType`: `b2b-saas` | `local-service` | `ecommerce` | `professional-services` | `publisher` | `other`
- `salesMotion`: `sales-led` | `product-led` | `hybrid` | `call-or-visit` | `checkout`
- `primaryConversion`: `book-demo` | `start-trial` | `sign-up` | `request-quote` | `call` | `purchase` | `subscribe` | `other`
- `market.level`: `global` | `country` | `state` | `city`
- `dealSize`: free text or `unknown`
- Companion state: never under `.palsync/cache/`. Tell the owner to commit it.
- Playbook mapping: `b2b-saas` → `b2b-saas`; `local-service` → `local-service`; all other types → `generic` (no type-specific evidence yet; say so to the owner).

## Lifecycle v3

`DRAFT` → `APPROVED` → `SHIPPED_TEST` → `PUBLISHED` (owner gives the date) → `MEASURED`. Type `off-site` goes `DRAFT` → `APPROVED` → `OWNER_DONE` → `MEASURED`; `growth-execute` never runs it. Open statuses for the overlap check: `DRAFT`, `APPROVED`, `SHIPPED_TEST`, `PUBLISHED`, `OWNER_DONE`.

## Spec order

| Spec | Title | Main files |
| --- | --- | --- |
| 16 | Business profile gate | `skills/growth-init`, `skills/seo-direction`, `templates/STRATEGY.template.md` |
| 17 | Evidence playbooks | `templates/PLAYBOOKS.md` (new) |
| 18 | SaaS BOFU blueprints | `templates/BLUEPRINTS.md`, `templates/STRATEGY.template.md` |
| 19 | `seo-direction` realign | `skills/seo-direction`, `templates/STRATEGY.template.md` |
| 20 | Context hygiene | `skills/seo-direction`, `skills/growth-propose`, `templates/CLAUDE.growth.md` |
| 21 | `growth-propose` realign | `skills/growth-propose`, `templates/PROPOSAL.template.md` |
| 22 | `growth-execute` realign | `skills/growth-execute` |
| 23 | `growth-measure` skill | `skills/growth-measure` (new) |
| 24 | Installer and rules | `bin/install.sh`, `AGENTS.md`, `MASTER_PLAN.md` ×2 |
| 25 | README v3 | `README.md` |
| 26 | v3 verification | spec + manifest only |
| 27 | First-party analytics (waits) | not in `execution_order`; runs only when `specs/ANALYTICS_CONTRACT.md` exists |

## v3 notes

- Spec 26 replaces the spec 03 and spec 15 checks for the v3 file set (12 shipped files). Do not edit passed specs.
- No v3 spec makes paid AuditHelm calls. Checks are file and grep checks.
- Skills stay under 200 lines each. When a spec adds rules, remove duplicated text so the limit holds.
