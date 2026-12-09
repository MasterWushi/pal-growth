# Spec 46: IndexNow After an Approved Production Publish

```yaml
id: "46-indexnow"
status: "pending"
depends_on:
  - "45-offline-seo-checks"
estimated_steps: 5
target_files:
  - "src/core/indexNow.js"
  - "src/cli/seoCommand.js"
  - "test/indexNow.test.js"
  - "skills/growth-measure/SKILL.md"
  - "skills/growth-execute/SKILL.md"
  - "skills/palbuilder-seo/references/seo-rules.md"
  - "README.md"
  - "MASTER_PLAN.md"
```

Read `specs/COMMON_V4.md` first.

## Goal

Tell Bing and the other IndexNow engines about changed URLs after an approved production publish (G1.10). Record the key owner (G0.8).

## Required changes

1. **Key file:** the key is a 32-character hex string, kept in `.palsync/indexnow.json` (`{ key, keyLocation, createdAt }`). It is a public value, not a secret. The site serves it at `/<key>.txt` through a workflow route, the same way as `robots.txt` (playbook 1.6 PalBuilder row). `growth-execute` adds the route as a normal scoped change; this spec does not edit site code.
2. **`src/core/indexNow.js`:** `submit({ host, key, keyLocation, urls, fetcher })` posts one JSON body to `https://api.indexnow.org/indexnow` (at most 10,000 URLs, same host only). Verify the endpoint, body fields, and response codes against the current IndexNow docs before you build; record the doc URL in a code comment. Return the status and a plain message for 200, 202, 400, 403, 422, and 429.
3. **CLI:** `pal-growth seo indexnow --urls <file|list> [--dry-run]`. It refuses when the key file is not reachable on the production host (one GET to `keyLocation`).
4. **When it runs:** a submit is an external write, so the owner approves each submit. It runs only for a production publish, only for the proposal's changed URLs, and never for a test instance. The owner runs it right after publish (the `growth-execute` hand-off message gives the exact command). When `growth-measure` records `Published:` and the publish date is 7 days old or less, it offers the submit; for older dates it skips it, because the engines have crawled by then. Log each result in the proposal. One rule line in `seo-rules.md`.
5. **`test/indexNow.test.js`:** fake fetcher: body shape, cross-host URL refused, test-instance host refused, 403 (key not found) message. **`README.md`, `MASTER_PLAN.md`:** document `.palsync/indexnow.json` and the subcommand.

## Signs of Success

```bash
set -euo pipefail
out=$(node bin/pal-growth.js seo --help 2>&1 || true)
grep -q "seo indexnow" <<<"$out"
for f in skills/growth-measure/SKILL.md skills/growth-execute/SKILL.md; do grep -qi "indexnow" "$f"; done
grep -q "indexnow.json" README.md
npm test
```

Then run the full spec 26 script. It must print `SPEC 26 PASSED`.
