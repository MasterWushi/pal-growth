# Spec 04: AuditHelm Contract Gate

```yaml
id: "04-audithelm-contract"
status: "pending"
depends_on:
  - "03-installer-readme-and-verification"
estimated_steps: 8
target_files:
  - "specs/AUDITHELM_CONTRACT.md"
```

## Goal

Confirm that both AuditHelm keyword tools are live, and record the exact contract of every AuditHelm tool that later specs use. Specs 05–15 cite this file instead of guessing. This spec is the gate: if `audithelm_keyword_metrics` or `audithelm_keyword_ideas` is not available, the chain stops here. The intended ideas contract is `specs/AUDITHELM_KEYWORD_IDEAS_BRIEF.md`; record what was actually built, and list each difference from the brief.

---

## Hard Constraints

1. Read-only on `/home/wushi/Projects/palsync` and `/home/wushi/Projects/PalBuilder/Audithelm-V1`. Never edit them.
2. At most **one** live `audithelm_keyword_metrics` call (at most **3** keywords) and **one** live `audithelm_keyword_ideas` call (`mode: seeds`, 1 seed, `limit` at most 20), for one client. Prefer inputs that are likely cached. Record the raw output shape, not the values.
3. Every fact in the contract cites a source: `file:line`, or `live call <date>`.
4. The working tree may hold uncommitted keyword-rule edits in `AGENTS.md`, `skills/seo-direction/SKILL.md`, `templates/CLAUDE.growth.md`, and `templates/STRATEGY.template.md`. Leave them. Spec 05 owns them.

---

## Steps

1. Follow `specs/CHAIN.md` Run protocol steps 1–2.
2. Find the keyword tool:
   - `rg -n "keyword_metrics|keywordMetrics|keyword_ideas|keywordIdeas|getKeywordIdeas" /home/wushi/Projects/palsync/src /home/wushi/Projects/PalBuilder/Audithelm-V1/workflows`
   - `git -C /home/wushi/Projects/palsync log --oneline -10` and the same for `Audithelm-V1`.
   - Check that both tools are committed on the default branch, not only in a working tree.
3. **Gate:** if `audithelm_keyword_metrics` or `audithelm_keyword_ideas` is not found or not committed, mark this spec `blocked` with the error `<tool> not available` and stop. Do not hand off.
4. Record for `audithelm_keyword_metrics`:
   - Exact MCP tool name, and the CLI equivalent (`palsync audithelm ... --json`) if one exists.
   - Input schema: client id, keyword list, location (format and level: country/state/city), language, and any other field. Max keywords per call.
   - Output fields per keyword: volume, KD, CPC/competition if present, cache age or fetch date, location used.
   - Semantics: `null` volume, KD level (country), cache TTL, the per-client monthly spend cap, and the exact error or field when the cap is reached.
4a. Record for `audithelm_keyword_ideas` the same items as step 4, plus: the supported `mode` values, the max seeds per call, which modes use state/city and which use country, whether rows carry volume and/or difficulty, the cost per call of each mode, and each difference from `specs/AUDITHELM_KEYWORD_IDEAS_BRIEF.md`.
5. Record for `audithelm_striking_distance`, `audithelm_triage`, `audithelm_crawl_pages`, `audithelm_page_facts`, `audithelm_dataforseo`, `audithelm_clients`: name, inputs with defaults, key output fields (source: `palsync/src/mcp/audithelmTools.js`, `palsync/src/core/audithelm.js`).
6. Record the GSC facts:
   - Default `audithelm_striking_distance` bounds hide data. State the wide bounds `{"minImpressions":0,"minPos":0,"maxPos":100}`.
   - Find where the 50-row cap comes from (search `Audithelm-V1/workflows/api.js` and `palsync/src/core/audithelm.js` for `limit`/`50`). State if a parameter can raise it.
7. If the tools are exposed in this session, make the allowed live calls (constraint 2). Get the client id from `audithelm_clients`. For a tool that is not exposed in this session, write `Live call: skipped (tool not exposed in session)`.
8. Write `specs/AUDITHELM_CONTRACT.md` with the sections: `## audithelm_keyword_metrics`, `## audithelm_keyword_ideas`, `## GSC tools`, `## Crawl and page tools`, `## Limits and costs`, `## Discovery`, `## Sources`. Under `## Discovery`, write one line in this exact format: `- **Discovery:** yes (audithelm_keyword_ideas: <modes>)`, then the source.

---

## Signs of Success

```bash
set -euo pipefail
f=specs/AUDITHELM_CONTRACT.md
test -s "$f"
for s in '## audithelm_keyword_metrics' '## audithelm_keyword_ideas' '## GSC tools' '## Crawl and page tools' '## Limits and costs' '## Discovery' '## Sources'; do
  grep -qF "$s" "$f" || { echo "missing section: $s"; exit 1; }
done
for t in audithelm_keyword_metrics audithelm_keyword_ideas 'mode' audithelm_striking_distance audithelm_triage audithelm_crawl_pages audithelm_page_facts audithelm_dataforseo 'minImpressions' 'null' 'location'; do
  grep -qF "$t" "$f" || { echo "missing term: $t"; exit 1; }
done
grep -qE '^- \*\*Discovery:\*\* yes' "$f" || { echo "Discovery line missing or not yes"; exit 1; }
grep -qE '[A-Za-z0-9_/.-]+\.(js|md|json):[0-9]+' "$f" || { echo "no file:line sources"; exit 1; }
for t in audithelm_keyword_metrics audithelm_keyword_ideas; do
  rg -q "$t" /home/wushi/Projects/palsync/src || { echo "$t not in palsync"; exit 1; }
done
echo "SPEC 04 PASSED"
```

## Handoff

Follow `specs/CHAIN.md` Handoff. Next: `05-keyword-rule-sync`, file `specs/05-keyword-rule-sync.md`.
