# International (hreflang) and local business — scope check only

Generic hreflang and local guidance lives in `.agents/growth-templates/PLAYBOOKS.md` -> `## local-service` and the checklist (G1.18 / N-I1). This file keeps only when to use them and the NAP rule.

## Scope check

- No real address → no LocalBusiness schema; use `Organization` (home) or `AboutPage` instead.
- One language → no hreflang tags at all. Wrong or partial hreflang is worse than none.
- After adding either, re-run `pal_seo_audit` and verify every alternate URL returns 200.

## NAP consistency (local)

- The Name, Address, and Phone must match exactly — same punctuation and formatting — in the visible footer, the Contact page, and the JSON-LD. Mismatches weaken the local entity.
- Hours: visible text on screen, not only inside JSON-LD or an image. Keep both in sync.
- JSON-LD rules: `structured-data.md`.
