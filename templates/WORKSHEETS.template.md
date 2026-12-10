# Playbook Worksheets

The working sheets that the SEO playbook asks for (Part 5 gates, Appendix B.2-B.4). Reference for `seo-direction` and `growth-propose`; not part of a proposal or `STRATEGY.md`.

## Rules

- When a skill first fills a sheet, it copies only that `##` section to `.palsync/growth-worksheets/<sheet-slug>.md` (for example `account-register.md`). Never copy the full template.
- Date every row (`YYYY-MM-DD`). Name the source of each fact.
- Never record a password or a key in any sheet. Record only where the credential lives (for example "owner password manager").
- A filled sheet is evidence for its gate IDs in `.palsync/growth-checklist.md`.

## Account register

Purpose: every outside account the site depends on, with two owners each. Gates: G0.8. Systems: registrar, DNS, host, CMS, CDN, Google Search Console, Bing Webmaster Tools, IndexNow key.

| System | Account | Owner | Backup owner | Where the credential lives | Last login test |
|---|---|---|---|---|---|

## Crawler decision record

Purpose: one written record of how each crawler class is treated. Gates: G1.2. Record four decisions: training crawlers, the Search Console "Search generative AI" control, snippet tags, and AI agents that browse for a user.

| Decision | Choice (allow / block / default) | Crawlers or tags | Reason | Owner approval | Date |
|---|---|---|---|---|---|

## Brand facts sheet

Purpose: one page of facts that the site and every profile must match. Gates: G2.5. Facts: legal name, trade name, category, one-line description, service list, price tiers, locations (full address), phone, email, opening hours, founding year, people and roles, official profile URLs, logo files. Update the sheet before you change any profile.

| Fact | Value | Source | Date |
|---|---|---|---|

Spot check (ten profiles):

| Profile URL | Match (yes / no) | Mismatch | Fix date |
|---|---|---|---|

## Schema matrix

Purpose: the structured data for each page type. Gates: G2.6. Use Google's Search Gallery as the source of supported types; re-check it each quarter.

| Page type | Schema type | Rich result (or none) | Required fields | Visible content that must match | Search Gallery check date |
|---|---|---|---|---|---|

## Page brief

Purpose: the plan written before each page. Gates: G4.11. Do not fill a sheet here: write the brief to `.palsync/growth-briefs/NNN-<slug>.md` with `BLUEPRINTS.md -> ## Content Brief`.

## Tool register

Purpose: every tool used for the client. Gates: G6.6. Review it each quarter.

| Tool | Owner | Monthly cost | Renewal date | Last reviewed |
|---|---|---|---|---|

## Update rule and response targets

Purpose: the client's written approval of the update response rule ("wait one week after Google marks the update complete") and of the response targets for manual actions, security issues, and scorecard delivery. Gates: G6.4, G6.8.

| Item | Rule or target | Client approval (name) | Approval date | Where the approval is filed |
|---|---|---|---|---|

## AI panel prompts

Purpose: the fixed prompt list for the AuditHelm AI visibility panel. Gates: Q5, G6.3 step 5. Reference for `seo-geo`; not part of a proposal or `STRATEGY.md`. Draft up to 20 prompts (brand, category, comparison, and problem prompts) from customer words in `.agents/product-marketing.md`. The owner approves the list before the panel runs. A change starts a new panel version; never compare results across versions. When the monthly panel runs, it asks each engine (ChatGPT, Perplexity, Gemini) every prompt.

| # | Category (`brand` / `category` / `comparison` / `problem`) | Prompt | Owner approval | Date |
|---|---|---|---|---|

| Panel version | Approved by | Approval date | First run month |
|---|---|---|---|

## Citation audit

Purpose: one row for each directory listing. Gates: N-L8, Q7.

| Directory | URL | Name | Address | Phone | Match (yes / no) | Fix date |
|---|---|---|---|---|---|---|

## Review procedure

Purpose: when to ask for a review, who asks, the request wording (no incentive, no gating), the reply rules, the escalation path for a bad review, and the reply time target. Gates: N-L2, N-P3.

| Item | Rule | Owner | Date |
|---|---|---|---|

## Service area

Purpose: the decision for each area the business serves. Gates: N-L4, N-L7.

| Area | Distance from base | Proof of service | Page that covers it | Decision (list / do not list) | Date |
|---|---|---|---|---|---|

## Integration brief

Purpose: facts for each integration page. Gates: N-B6.

| Partner tool | Setup steps | Data that moves | Limits | Screenshot | Verified by | Date |
|---|---|---|---|---|---|---|

## Comparison brief

Purpose: facts for each comparison or alternatives page. Gates: N-B2, N-C4.

| Products | Claim | Data source | Date checked | Trade-offs | Reviewer |
|---|---|---|---|---|---|

## Facet log

Purpose: the rule for each filter URL. Serves playbook section 1.10 (no gate ID).

| Filter | Should rank (yes / no) | Rule applied (canonical / `robots.txt` / `noindex` / none) | Date | Check result |
|---|---|---|---|---|

## Discontinued-URL log

Purpose: what happens to the URL of each discontinued product. Serves playbook section 1.10 (no gate ID).

| Product | Date | Rule applied (`200` / `301` / `410`) | Target | Last check |
|---|---|---|---|---|

## E-E-A-T checklist

Purpose: the trust signals on each advice or article page. Gates: N-P1, N-P6, N-M1.

| Page | Named author | Author page with credentials | Reviewer | Sources cited | Date and last review date | Contact and policy pages | First-hand evidence |
|---|---|---|---|---|---|---|---|

## Syndication log

Purpose: each article that a partner republishes. Gates: N-M7.

| Article | Partner | Date | Canonical or `noindex` status | Last check |
|---|---|---|---|---|

## Link-vetting log

Purpose: a pass or fail for each new link source before it counts. Gates: G5.4, G5.6.

| Date | Linking site | Organic traffic (figure and tool) | Topic fit | Outgoing links clean | Result (pass / fail) |
|---|---|---|---|---|---|

## Disavow log

Purpose: the reason for any disavow file and the record of any manual action. Gates: G5.8. A disavow needs both Google conditions: many spammy or paid links, and they caused a manual action or likely will. Try removal first. The disavow tool needs a URL-prefix property; a new file replaces the old file.

| Date | Domain or URL | Many spammy or paid links (yes / no) | Manual action now or likely (yes / no) | Removal tried | Manual action fix | Review request date | Answer |
|---|---|---|---|---|---|---|---|
