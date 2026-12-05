# Spec 19: `seo-direction` Realign (Use the Data, Score with a Rubric)

```yaml
id: "19-seo-direction-realign"
status: "pending"
depends_on:
  - "18-saas-blueprints"
estimated_steps: 8
target_files:
  - "skills/seo-direction/SKILL.md"
  - "templates/STRATEGY.template.md"
```

## Goal

`seo-direction` uses every data source it pulls, ranks work by the playbook (not by volume), and scores relevance with a written rubric. Fixes `specs/EVIDENCE_V3.md` A.1, A.3, A.7, and B (competitor source, keyword value).

## Hard Constraints

1. Follow `specs/CHAIN.md` Run protocol and Guardrails. No paid calls.
2. Apply the **Analytics rule** (canonical text, `specs/CHAIN_V3.md`) to the skill's analytics rule.
3. Never fabricate volume, KD, or AI metrics. A source with no data is written as `no data`.
4. Skill stays under 200 lines. Spec 20 will remove the duplicated AuditHelm paragraph; you may shorten it now to make room.

## Required changes (`seo-direction`)

1. **Playbook first.** After Step 1, read only the matching `PLAYBOOKS.md` section. Steps 3–7 follow its Order of work, Tier 1 pages, and Keyword rules.
2. **GSC wording.** Replace "full query list" with: "at most 25 top queries, 25 top pages, and 100 query/page pairs per period; not a full list". Record the row counts in `STRATEGY.md`.
3. **Competitors.** Source order: (1) owner-named competitors from sales calls and lost deals (ask once if `product-marketing.md` has none; b2b-saas and professional-services only), (2) `competitors_domain` overlap from `audithelm_dataforseo`, (3) SERP overlap from Step 6. Remove "rank them by SERP overlap" as the only rule.
4. **Keyword value.** Step 3 Score ranks clusters by: Business Relevance (rubric), buying stage (BOFU > MOFU > TOFU), playbook priority of the page type, then volume and KD. A BOFU cluster with low or `no data` volume can be a target. Say so in the Cluster Summary `Action` column.
5. **Business Relevance rubric (0–100).** Write it in the skill as 4 parts: ICP fit (0–30), offer match (0–30), buying stage (0–25: BOFU 25, MOFU 15, TOFU 5), commercial intent words (0–15). Record the 4 part scores, not only the total. Cutoff 60 stays.
6. **Use the pulled data** (Step 2 data must land somewhere):
   - Backlinks/referring domains (client vs top competitors) → new STRATEGY section `Off-Site & AI Visibility` and a winnability note per cluster.
   - LLM mentions and AI Overview citations → same section, with the date of the snapshot and "citations drift; compare over time".
   - GBP info/reviews and Maps pack → only for `local-service`. Mined review phrases → `Customer Language` subsection (exact quotes, source, date).
   - `audithelm_page_facts` links → internal-link gaps and orphan Tier 1/2 pages in STRATEGY section 5.
   - If a source returns nothing, write `no data` and the tool name.
7. **AI crawler access.** Add a check of `robots.txt` (via `pal_fetch` or the crawl) for blocks on AI crawlers; record the result in `Off-Site & AI Visibility`.

## Required changes (`STRATEGY.template.md`)

- New section `## 8. Off-Site & AI Visibility` with tables: referring domains (client vs competitors, snapshot date), AI mentions/citations (snapshot date), AI crawler access, owner-action levers from the playbook.
- New subsection `### Customer Language` under section 3 (local-service: GBP reviews; other types: owner-supplied quotes, sales-call notes).
- Keyword Universe table: add `Stage` (`BOFU`/`MOFU`/`TOFU`) and replace `Business Relevance` with `Relevance (ICP/Offer/Stage/Intent = total)`.
- Telemetry header: remove "full query list" wording.

## Steps

1. Run the Run protocol steps 1–2. Read both target files, `templates/PLAYBOOKS.md`, and `specs/AUDITHELM_CONTRACT.md` (GSC and DataForSEO parts).
2. Make the changes. Keep step numbers stable where possible.
3. Run Signs of Success. Commit `feat(spec-19): realign seo-direction to playbooks and pulled data`. Do the Handoff.

## Signs of Success

```bash
set -euo pipefail
f=skills/seo-direction/SKILL.md; t=templates/STRATEGY.template.md
[ "$(wc -l < "$f")" -le 200 ] || { echo "skill too long"; exit 1; }
! grep -qF 'full query list' "$f" "$t" || { echo "old GSC wording"; exit 1; }
for s in 'PLAYBOOKS.md' 'lost deals' 'ICP fit' 'offer match' 'buying stage' 'BOFU' 'Off-Site & AI Visibility' 'Customer Language' 'audithelm_page_facts' 'AI crawler' 'citations drift' 'no data'; do
  grep -qF "$s" "$f" || { echo "skill missing: $s"; exit 1; }
done
for s in '## 8. Off-Site & AI Visibility' '### Customer Language' 'Stage' 'ICP/Offer/Stage/Intent'; do
  grep -qF "$s" "$t" || { echo "template missing: $s"; exit 1; }
done
grep -qiE 'never add analytics' "$f" || { echo "analytics rule"; exit 1; }
echo "SPEC 19 PASSED"
```

## Handoff

Follow `specs/CHAIN.md` Handoff. Next: `20-context-hygiene`, file `specs/20-context-hygiene.md`.
