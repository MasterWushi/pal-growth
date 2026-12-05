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

Confirm that the AuditHelm keyword update is live, and record the exact contract of every AuditHelm tool that later specs use. Specs 05–15 cite this file instead of guessing. This spec is the gate: if `audithelm_keyword_metrics` is not available, the chain stops here.

---

## Hard Constraints

1. Read-only on `/home/wushi/Projects/palsync` and `/home/wushi/Projects/PalBuilder/Audithelm-V1`. Never edit them.
2. At most **one** live `audithelm_keyword_metrics` call, with at most **3** keywords, for one client. Prefer keywords that are likely cached. Record the raw output shape, not the values.
3. Every fact in the contract cites a source: `file:line`, or `live call <date>`.
4. The working tree may hold uncommitted keyword-rule edits in `AGENTS.md`, `skills/seo-direction/SKILL.md`, `templates/CLAUDE.growth.md`, and `templates/STRATEGY.template.md`. Leave them. Spec 05 owns them.

---

## Steps

1. Follow `specs/CHAIN.md` Run protocol steps 1–2.
2. Find the keyword tool:
   - `rg -n "keyword_metrics|keywordMetrics" /home/wushi/Projects/palsync/src /home/wushi/Projects/PalBuilder/Audithelm-V1/workflows`
   - `git -C /home/wushi/Projects/palsync log --oneline -10` and the same for `Audithelm-V1`.
   - Check that the tool is committed on the default branch, not only in a working tree.
3. **Gate:** if `audithelm_keyword_metrics` is not found or not committed, mark this spec `blocked` with the error `audithelm_keyword_metrics not available` and stop. Do not hand off.
4. Record for `audithelm_keyword_metrics`:
   - Exact MCP tool name, and the CLI equivalent (`palsync audithelm ... --json`) if one exists.
   - Input schema: client id, keyword list, location (format and level: country/state/city), language, and any other field. Max keywords per call.
   - Output fields per keyword: volume, KD, CPC/competition if present, cache age or fetch date, location used.
   - Semantics: `null` volume, KD level (country), cache TTL, the per-client monthly spend cap, and the exact error or field when the cap is reached.
   - **Discovery:** does it return new keyword ideas from a seed? Answer `yes` or `no` with the source.
5. Record for `audithelm_striking_distance`, `audithelm_triage`, `audithelm_crawl_pages`, `audithelm_page_facts`, `audithelm_dataforseo`, `audithelm_clients`: name, inputs with defaults, key output fields (source: `palsync/src/mcp/audithelmTools.js`, `palsync/src/core/audithelm.js`).
6. Record the GSC facts:
   - Default `audithelm_striking_distance` bounds hide data. State the wide bounds `{"minImpressions":0,"minPos":0,"maxPos":100}`.
   - Find where the 50-row cap comes from (search `Audithelm-V1/workflows/api.js` and `palsync/src/core/audithelm.js` for `limit`/`50`). State if a parameter can raise it.
7. If the tool is exposed in this session, make the one allowed live call (constraint 2). Get the client id from `audithelm_clients`. If the tool is not exposed in this session, write `Live call: skipped (tool not exposed in session)`.
8. Write `specs/AUDITHELM_CONTRACT.md` with the sections: `## audithelm_keyword_metrics`, `## GSC tools`, `## Crawl and page tools`, `## Limits and costs`, `## Discovery`, `## Sources`. Under `## Discovery`, write one line in this exact format: `- **Discovery:** yes` or `- **Discovery:** no`, then the source.

---

## Signs of Success

```bash
set -euo pipefail
f=specs/AUDITHELM_CONTRACT.md
test -s "$f"
for s in '## audithelm_keyword_metrics' '## GSC tools' '## Crawl and page tools' '## Limits and costs' '## Discovery' '## Sources'; do
  grep -qF "$s" "$f" || { echo "missing section: $s"; exit 1; }
done
for t in audithelm_keyword_metrics audithelm_striking_distance audithelm_triage audithelm_crawl_pages audithelm_page_facts audithelm_dataforseo 'minImpressions' 'null' 'location'; do
  grep -qF "$t" "$f" || { echo "missing term: $t"; exit 1; }
done
grep -qE '^- \*\*Discovery:\*\* (yes|no)' "$f" || { echo "Discovery answer missing"; exit 1; }
grep -qE '[A-Za-z0-9_/.-]+\.(js|md|json):[0-9]+' "$f" || { echo "no file:line sources"; exit 1; }
rg -q 'audithelm_keyword_metrics' /home/wushi/Projects/palsync/src || { echo "tool not in palsync"; exit 1; }
echo "SPEC 04 PASSED"
```

## Handoff

Follow `specs/CHAIN.md` Handoff. Next: `05-keyword-rule-sync`, file `specs/05-keyword-rule-sync.md`.
