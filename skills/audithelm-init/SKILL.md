---
name: audithelm-init
description: "/audithelm-init: one-time AuditHelm login, site link, and SEO baseline for this pal. Use when a workspace is not linked to AuditHelm. Not for keyword research (use seo-direction)."
---

# audithelm-init: one-time AuditHelm setup for this site

Run once per pal workspace. After it, `/seo-geo`, `/seo-verify`, and `growth-propose` work on
this site. `/seo-fix` and `/seo-autofix` have no standalone run: `growth-execute` invokes them
inside an APPROVED proposal's Pass A only. Rules: `../palbuilder-seo/references/seo-rules.md`.

**Secrets:** never ask for a key, user, or password in chat. Never echo a secret, and never write it
to a file in the workspace. The saved login lives in the OS keychain.

## 1. Status

Run `pal-growth audithelm status --json`. If `configured` is true and `linkedClientId` is set, report the
linked client and host and stop, unless the user asks to relink (then go to step 4).

## 2. API key (only if `missing` lists the API key)

- **T3 Code:** load the tool with ToolSearch `select:mcp__t3-code__request_secret`. Call it with
  `delivery: "file"`, label `AuditHelm API key (ahk_…)`, and a reason that says where to create it:
  AuditHelm console → Settings → API access → Create key. In the same command, run
  `pal-growth audithelm login --api-key-file "<file>"` with the returned file path.
- **Other hosts (no `request_secret` tool):** tell the user to run `pal-growth audithelm login` in their
  own terminal. It asks for the key with a hidden prompt. Wait until they say it is done.

## 3. Verify

Run `pal-growth audithelm clients --json`. If it fails with an auth error from the web service (not an
API key error), ask for a separate web-service user and password the same way: two `request_secret`
calls (`delivery: "file"`), then
`pal-growth audithelm login --user-file "<user file>" --pass-file "<pass file>"` in the same command.
Outside T3 Code, the user runs `pal-growth audithelm login --user-file <path> --pass-file <path>` in
their terminal with files they make outside the workspace. Run `clients` again.

## 4. Link the site

Find the site host from the pal: the canonical, `og:url`, or sitemap host in the pal pages, or a
domain the user names. Run `pal-growth audithelm link --domain <host>`.

- `ok: true`: report the clientId and host.
- `ambiguous` or `no_match`: show the candidates (clientId, name, host) and ask the user to pick one
  with the structured question tool. Then run `pal-growth audithelm link <clientId>`.
- No clients at all: tell the user to add the site as a client in AuditHelm first, then run
  `/audithelm-init` again.

## 5. Drift baseline

Run `pal-growth seo drift --snapshot --baseline .palsync/seo-baseline.json --dir .` and report the
route count.

## 6. Positioning brief

If `.palsync/seo-context.md` is missing, create this stub and ask the user to fill it:

```markdown
# SEO context
- Product: <what the site sells or does, one line>
- Audience: <who searches for it>
- Primary topics: <3–5 topics or query themes>
- Competitors: <names or domains>
- Claims to avoid: <facts we cannot prove, banned wording>
```

## 7. Tool refresh and smoke test

Call one read-only pal-growth MCP tool (for example `pal_seo_check {check: "lint"}`) so the server registers the
`audithelm_*` tools. Then run a read-only triage: `audithelm_triage`, or
`pal-growth audithelm triage --json` if the tools are not listed. Summarize it in at most 5 lines:
latest check, active findings count, top failing rules, Search Console totals, and the suggested next
skill (`growth-propose`). Do not update findings or recheck.
