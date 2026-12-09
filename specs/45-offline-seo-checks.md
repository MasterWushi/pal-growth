# Spec 45: Offline SEO Checks for Bots, Redirects, Certificates, and Depth

```yaml
id: "45-offline-seo-checks"
status: "pending"
depends_on:
  - "44-playbook-worksheets"
estimated_steps: 6
target_files:
  - "src/core/seoLocal.js"
  - "src/core/seoReach.js"
  - "src/cli/seoCommand.js"
  - "src/mcp/seoTools.js"
  - "test/seoReach.test.js"
  - "skills/seo-verify/SKILL.md"
  - "README.md"
  - "MASTER_PLAN.md"
```

Read `specs/COMMON_V4.md` first.

## Goal

Add the playbook checks that one HTTP client can do: per-bot access (G1.3), redirect variants (G1.4), certificate expiry (G1.14), and click depth and orphans from the local pages (G3.5-G3.7).

## Required changes

1. **`src/core/seoReach.js`:** new module. Every function takes an injectable `fetcher` (default: Node `fetch`) and `tlsReader` (default: `tls.connect` with `servername`), so that tests use no network.
   - `botAccess(origin, paths)`: for each user agent in a fixed list (Googlebot, Bingbot, OAI-SearchBot, ChatGPT-User, GPTBot, PerplexityBot, ClaudeBot, Google-Extended as a robots.txt token only), read `robots.txt` rules and fetch each path once. Report the robots.txt verdict, the HTTP status, and a `blocked` flag when the status is 401, 403, 429, or 503. A user-agent test does not prove a firewall rule; say so in the output.
   - `redirectVariants(host)`: request `http://`, `https://`, with and without `www.`, and with a trailing slash. Follow at most 5 hops by hand. Pass when every variant reaches one final URL with one 301 or 308 hop.
   - `certExpiry(host)`: days until `valid_to`. Warn under 30 days, error under 7 days.
   - `clickDepth(dir)`: build the link graph from the local `pages/` hrefs that `seoLocal` already parses. Report depth from the home page, pages deeper than 3 clicks, and orphans (no inlink). State that dynamic links (workflow data) are not seen.
2. **CLI:** `pal-growth seo reach --origin <url> [--json]` runs the first three. `pal-growth seo depth [--json] [--dir <ws>]` runs the fourth with no network. Exit 1 on an error result.
3. **MCP:** add `pal_seo_reach` and `pal_seo_depth` in `src/mcp/seoTools.js` with the same schema style as `pal_seo_lint`. Read-only.
4. **Safety:** at most 1 request per second per host, at most 60 requests per run, and only to the `--origin` host. Never send cookies or credentials.
5. **`test/seoReach.test.js`:** fake fetcher and TLS reader cases: a 403 for one bot, a two-hop redirect chain (fail), a clean single hop (pass), a certificate at 5 days (error), an orphan page, and a depth-4 page.
6. **`seo-verify`:** run `seo reach` against the test instance and production origin, and `seo depth` after edits. **`README.md`, `MASTER_PLAN.md`:** list the two subcommands and tools.

## Signs of Success

```bash
set -euo pipefail
out=$(node bin/pal-growth.js seo --help 2>&1 || true)
grep -q "seo reach" <<<"$out"
grep -q "seo depth" <<<"$out"
for f in src/mcp/seoTools.js README.md; do grep -q "pal_seo_reach" "$f"; grep -q "pal_seo_depth" "$f"; done
grep -q "seo reach" skills/seo-verify/SKILL.md
npm test
```

Then run the full spec 26 script. It must print `SPEC 26 PASSED`.
