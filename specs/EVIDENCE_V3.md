# Evidence Record v3 (recorded 2026-12-05)

Source material for specs 16–26 and 30. Playbooks, scores, and rules in v3 must trace to a line here. Copy numbers exactly. Cite only these URLs. Full briefs (local paths, not shipped):

- `~/.cache/web-research-mcp/briefs/20261205-211839-what-are-the-most-important-google-682af2.md` (local SEO, Google guidance, prioritization, AI citations)
- `~/.cache/web-research-mcp/briefs/20261205-211854-what-do-evidence-based-cro-practitioners-d020a0.md` (CRO, low traffic)
- `~/.cache/web-research-mcp/briefs/20261205-212426-what-seo-work-drives-pipeline-and-1b10e0.md` (B2B SaaS SEO, AI shortlists, SaaS CRO, measurement)

**Evidence quality.** Ranking-factor weights are expert surveys, not Google statements. GBP and AI-citation studies are correlational. Most CRO lift numbers are vendor claims with no controlled test. G2 sells review-site presence. Most SaaS case data comes from agencies. Write these caveats into any shipped file that uses the numbers.

---

## A. Audit of pal-growth v2 (why v3 exists)

Evidence: the 4 skills, the templates, `specs/AUDITHELM_CONTRACT.md`, palsync `seo-triage`/`seo-striking`/`seo-geo`, and the MLC run (`/home/wushi/PalBuilder/Major-League-Coatings`, 2026-12-04, 15 proposals).

1. **Thin GSC data.** AuditHelm stores at most 25 top queries, 25 top pages, and 100 query/page pairs per period (contract, GSC tools). Skills call it the "full query list". The sparse-data branch starts below 20 rows.
2. **Local keyword data.** MLC Keyword Universe: 60 rows; volume `no data` on 34, `10` on 17, `0` on 4. KD is country-level. Labs modes (`competitor_ranked`, `gap`) ignore state/city with no error (contract line 53).
3. **Data pulled but not used.** `seo-direction` Step 2 pulls backlinks, referring domains, AI Overview citations, LLM mentions, Maps pack, and GBP reviews. No later step and no MLC proposal uses AI citations, LLM mentions, GBP, or `audithelm_page_facts`. Backlinks appear in one `STRATEGY.md` line. The palsync seo skills do not interpret this data either. `seo-direction` can only write `STRATEGY.md`, which has no section for mined review phrases.
4. **No business-type input.** All rules assume a local service business (service areas, city-level volume). The main use of pal-growth is B2B SaaS.
5. **Context load.** One `seo-direction` run can pull uncapped `audithelm_crawl_pages` rows and up to 12 × 200 keyword-idea rows. One site-wide `growth-propose` run loads 3 full-page PNGs per URL plus `impeccable` (4,878 reference lines) and `cro` (670 reference lines). The AuditHelm paragraph is copied into 5 shipped files. MLC failures (bundled and duplicate proposals, "Not assessed", early owner question) were each fixed with more rule text (specs 09, 11).
6. **No outcome loop.** Work stops at `SHIPPED_TEST`. `## Tested Learnings` is written at ship time, before any result exists.
7. **Unscored relevance.** Business Relevance 0–100 has no rubric but a hard 60 cutoff.
8. **On-site only.** Every proposal type changes site code. There is no owner-action type for off-site work.

## B. What matters: B2B SaaS

- **BOFU first.** The 5 page types: competitor comparison (us vs X), alternatives, integrations, use-case/industry, pricing-adjacent. Build order: comparisons with competitors met most in sales calls, then alternatives, then top integrations. List competitors from sales calls and lost deals, not only market leaders. Put them on the main site, linked from product and pricing pages. — https://ballistic.media/insights/saas-bottom-of-funnel-seo, https://seobro.com/blog/b2b-saas-seo
- One decision-stage page converted at 17% vs 0.24% for high-traffic educational pages. — https://flyingcatmarketing.com/content-marketing/strategies-sqls
- BOFU keywords show tiny volumes but convert at rates editorial content never approaches. Value keywords by deal size, not volume. — https://seobro.com/blog/b2b-saas-seo, https://www.outrank.so/blog/seo-for-b-2-b
- Product-led (PLG) companies weight informational content more than sales-led companies. — https://www.leverdigital.co.uk/guides/seo-for-b2b-saas
- Links still decide the top 3 in competitive SaaS SERPs; quality beats quantity; digital PR is the preferred way to earn links. — https://seoprofy.com/blog/saas-link-building, https://searchengineland.com/guide/digital-pr-for-seo

### AI answers and shortlists (B2B software)

- Sources that influence the vendor shortlist: GenAI chatbots 17.1%, software review sites 15.1%, vendor site 12.8% (G2 2025, verified on source). Buyers who name 1 vendor rose from 31% (2023) to 38% (2025). — https://learn.g2.com/hubfs/G2-2025-Buyer-Behavior-Report-AI-Always-Included.pdf
- G2 recommends that sites check that indexation directives, CDN settings, and bot protection do not block LLM crawlers. — same URL
- ChatGPT's most cited B2B SaaS domains skew to UGC, community, and review sites: Reddit, G2, PCMag, Gartner. — https://higoodie.com/blog/most-cited-b2b-saas-domains-in-ai-search
- A page is cited only after the model's search step returns it (100% of 22,315 cited URLs). Citations drift: after 2 weeks 40% (ChatGPT), 47% (Gemini), 22% (Perplexity) are still shared. — https://arxiv.org/html/2610.15033
- Referring-domain count was the strongest single predictor of ChatGPT citation (129,000 domains). — https://www.searchenginejournal.com/new-data-top-factors-influencing-chatgpt-citations/561954/
- Cited text correlates with clear summaries, Q&A format, section structure, and a non-promotional tone. — https://www.semrush.com/blog/content-optimization-ai-search-study/

### SaaS CRO

- Positioning clarity first: what it does, who it is for, what to do next. In 10,008 SaaS homepages, the headline alone said what the product does on 46.0%; headline + subheading on 87.4%. 47.4% link to pricing. 49.6% link to case studies. (verified on source) — https://adamhughes.studio/research/b2b-saas-homepages-2026
- One primary CTA; competing demo/trial/sales buttons cause no decision. — https://www.flowhivedigital.com/insights/b2b-saas-homepage-conversion
- Pricing: show a number or starting point, explain cost drivers, answer contract/cancel/export objections. — https://www.kalex.studio/blog/saas-website-design-that-converts-b2b
- Specific, checkable proof beats impressive proof. — https://quarter.digital/blog/b2b-saas-website-best-practices-structure-proof-and-conversion
- Match demo vs trial to how the product is bought; demo forms with real calendar slots and fast follow-up. — https://customcodedwebsites.com/blog/saas-websites-convert-trial-users-1/

### SaaS measurement

- Primary KPIs: visitor-to-demo/trial rate and pipeline from organic and AI search; rankings and traffic are leading signals only. — http://flyingcatmarketing.com/seo/metrics
- Self-reported attribution: a required open-text "How did you hear about us?" field on demo/contact forms. — https://www.refinelabs.com/blog/attribution-mirage, https://www.bordeauxandburgundy.com/insights/b2b-attribution-self-reported-and-crm
- AI mention rate over a fixed prompt set, tracked over time. — http://flyingcatmarketing.com/seo/metrics

## C. What matters: local service

- Grouped factor weights (Whitespark 2026 survey via BrightLocal, verified on source). Local pack: GBP 32%, Reviews 20%, On-page 15%, Behavioral 9%, Links 8%. Local organic: On-page 33%, Links 24%, Behavioral 10%, Personalization 8%, GBP 7%, Citations 7%. Top local organic factors: dedicated page for each service; geographic keyword relevance. Low-impact GBP factors: geo-tagged photos, keywords in review replies, keywords in GBP description, post quantity. — https://www.brightlocal.com/learn/google-local-algorithm-and-ranking-factors/
- Review count shows the widest spread: 39.3% top-three rate at 1–5 reviews vs 73.0% at 201–500 (16,098 profiles, correlational, sample leans to strong performers). — https://localo.com/blog/top-local-seo-ranking-factors
- Local CRO: service, place, and next action in the first two sentences (NN/g F-pattern); dated before/after comparison instead of A/B tests. — https://www.basaropt.com/post/conversion-rate-optimization-fixes

## D. Cross-type rules

- Google: E-E-A-T is not a ranking factor itself; trust is most important; sites made mainly to match specific queries were a March 2024 target. — https://developers.google.com/search/docs/fundamentals/creating-helpful-content, https://blog.google/products/search/google-search-update-march-2024
- Prioritize by expected gain (GSC impressions × CTR at the target position) against effort and confidence; score only confirmed diagnoses; compare forecast vs observed results each quarter. — https://getspike.ai/blog/seo-prioritization-framework, https://mocobin.com/basic/seo-prioritization-framework/, https://growths.xyz/seo-prioritization-framework
- GSC impressions/positions changed in late 2025 when Google dropped `&num=100`; do not compare across that date. — https://searchengineland.com/estimate-traffic-impact-seo-fixes-479814
- Low traffic: A/B tests need roughly 500 conversions per month (rule of thumb). Fix confirmed breakage first (forms that do not deliver need no test). Use dated before/after comparisons, one change at a time. — https://mouseflow.com/blog/cro-for-low-website-traffic-7-tactics-for-optimizing-without-a-b-testing/, https://iuntsevich.cz/en/blog/website-ab-testing-low-traffic
- "Follow best practices" is a CRO myth when it replaces evidence. — https://cxl.com/blog/conversion-optimization-myths
- **No evidence found:** time from change to ranking effect; GSC comparison window length. v3 defaults (28-day windows, first check ≥ 28 days after publish) are owner-adjustable assumptions, not research findings.
- **Playbooks:** ecommerce, professional-services, and publisher evidence is recorded in section F.

## E. External requests (not pal-growth work)

- AuditHelm owner: raise or make configurable the GSC caps (25 queries, 25 pages, 100 query/page pairs) and add a date-range input to `audithelm_striking_distance`.
- Owner: the first-party analytics source is in development. When it exists, record its contract in `specs/ANALYTICS_CONTRACT.md` (tool names, metrics, date ranges) so spec 27 can run.

## F. Playbooks for ecommerce, professional-services, and publisher (fetched 2026-12-05)

Evidence for `templates/PLAYBOOKS.md` sections `## ecommerce`, `## professional-services`, and `## publisher`. Every claim and quote below was read in fetched page text on 2026-12-05. Agency guides and single-firm case studies are thinner evidence than controlled tests.

### ecommerce

- Average documented cart abandonment is 70.22% across 50 studies; better checkout design is estimated to lift conversion 35.26%. Quote: "conversion lift possible via checkout UX 35.26%" — https://baymard.com/lists/cart-abandonment-rate (fetched 2026-12-05)
- Across 100 stores the median shelf ratio was about two category clicks for every product click; the typical store had nine product pages for every category page. Quote: "the median shelf ratio was roughly 2:1 — about two category clicks for every product click" — https://searchengineland.com/category-vs-product-pages-which-does-google-favor-498122 (fetched 2026-12-05)
- On page one of 32,794 product-search results, category/listing pages were more than half and product pages under 5%; about 7 in 10 US product searches put a category page at #1. Quote: "more than half and product pages under 5%" — https://www.suffdigital.com/resources/data-studies/category-vs-product-page-rankings (fetched 2026-12-05)
- Organic is 23.56% of ecommerce traffic (Similarweb 2025); no reliable universal statistic shows PLPs receive a fixed percentage more traffic than PDPs; filter combinations can split indexing signals across duplicate pages. Quote: "create a near-infinite URL space, split indexing signals across duplicate pages" — https://seosherpa.com/ecommerce-seo-statistics (fetched 2026-12-05)
- Correct GTINs gave retailers a 20% increase in clicks on average. Quote: "a 20% increase in clicks on average" — https://support.google.com/merchants/answer/7380908 (fetched 2026-12-05)
- Reviews raised conversion 190% on lower-priced and 380% on higher-priced products; purchase likelihood peaks at ratings in the 4.0–4.7 range. Quote: "peaks at ratings in the 4.0 – 4.7 range" — https://spiegel.medill.northwestern.edu/how-online-reviews-influence-sales (fetched 2026-12-05)
- Guides earned 61.9% of citations from 30.2% of cited pages, product pages 6.4% from 25.1%; guides averaged 12.4 citing responses per page vs 1.5 for products. Quote: "12.4 citing responses" — https://www.thehoth.com/blog/ecommerce-ai-citation-report (fetched 2026-12-05)
- 52% of desktop, 62% of mobile, and 64% of app sites have mediocre or worse product-page UX; 81% do not show price per unit. Quote: "mediocre or worse" — https://baymard.com/research-articles/current-state-ecommerce-product-page-ux (fetched 2026-12-05)
- Organic revenue should be reported by landing-page type (category, product, blog, other). Quote: "We break this down by landing page type (category, product, blog, other)" — https://ecomseo.co/blog/ecommerce-seo (fetched 2026-12-05)

### professional-services

- Average response to an inbound professional-services lead is 45 hours and only 22% reply within five minutes; consulting is 52 hours and 18%. Quote: "22% reply within five minutes" — https://www.octoagency.io/blog/professional-services-demo-request-statistics (fetched 2026-12-05)
- 51.9% had ruled out a referred firm before speaking to it. Quote: "ruled out a referred firm before speaking to it" — https://www.octoagency.io/blog/professional-services-demo-request-statistics (fetched 2026-12-05)
- 67% of 1,000 law firms did not reply to an emailed enquiry (Clio 2024 Legal Trends); 52.6% of professional-services conversions are calls (56.3% legal). Quote: "67% of 1,000 law firms did not reply to an emailed enquiry" — https://www.octoagency.io/blog/professional-services-website-conversion-rate-statistics (fetched 2026-12-05)
- Six service pages produced 766 tracked leads worth an estimated $114,000 over thirteen months. Quote: "766 tracked leads worth an estimated $114,000" — https://www.prontomarketing.com/case-studies/accounting-firm-seo (fetched 2026-12-05)
- The local pack gets about 44% of clicks vs about 29% organic and appears before organic about 93% of the time. Quote: "Local packs get about 44% of user clicks" — https://lawrank.com/seo-for-lawyers/local-seo/ (fetched 2026-12-05)
- 48% of clicks go to ads (LSA + PPC). Quote: "a whopping 48% (LSA + PPC) of clicks going to ads" — https://jurisdigital.com/research/click-study-google-local-service-ads-lawyers/ (fetched 2026-12-05)
- Organic still wins long-tail practice questions. Quote: "long-tail practice questions" — https://www.ilawyermarketing.com/click-test-study-lsa-local-pack-organic-google-serps (fetched 2026-12-05)
- 52% of decision-makers prefer buying digitally vs 27% who prefer human contact. Quote: "52% of decision-makers in the professional services sector prefer the speed and convenience of buying digitally" — https://www.b2binternational.com/wp-content/uploads/2025/02/What-Marketers-in-the-Professional-Services-Sector-Need-to-Know-to-Win-in-2025-Final.pdf (fetched 2026-12-05)
- Firm-owned pages supply 55.84% of citations across 13,835 AI answers (Aug–Nov 2026); focused 1–4 market specialists win 41.4% of #1 spots vs 17.2% for 20+ market giants. Quote: "55.84% of citations" — https://parse.gl/blog/ai-visibility-for-professional-services (fetched 2026-12-05)

### publisher

- Discover drives 67.51% of Google mobile traffic to news publishers (2023 37% -> 2024 60% -> late 2025 67.51%, NewzDash >400 publishers). Quote: "67.51% of Google mobile traffic" — https://www.instantpress.co/blog/google-discover-statistics-2026 (fetched 2026-12-05)
- Chartbeat reports 68% of Google traffic across about 2,000 sites. Quote: "68% of Google traffic" — https://pressgazette.co.uk/comment-analysis/google-discover-traffic-news-websites-2025 (fetched 2026-12-05)
- Google is 25% of publisher traffic (17% Discover, 8% search); direct traffic declined from a 23% share to a 20% share. Quote: "Direct traffic declined from a 23% share ... to a 20% share" — https://digiday.com/media/referral-traffic-from-google-discover-increases-in-2024-amid-the-steady-decline-of-referrals-from-social/ (fetched 2026-12-05)
- Publishers do not submit sites to News; Google discovers news content through Search technologies. Quote: "Publishers don't need to submit their site to be eligible ... Google algorithmically discovers news content through Search technologies" — https://support.google.com/news/publisher-center/answer/9606634 (fetched 2026-12-05)
- Discover requires no special tags or structured data. Quote: "no special tags or structured data are required" — https://developers.google.com/search/docs/appearance/google-discover (fetched 2026-12-05)
- Crawl-to-referral ratios range from Anthropic's 70,900:1 to Mistral's 0.1:1 (June 2025). Quote: "the ratios range from Anthropic's 70,900:1 down to Mistral's 0.1:1" — https://blog.cloudflare.com/ai-search-crawl-refer-ratio-on-radar (fetched 2026-12-05)
- Median offer exposure is 16.3% and median conversion 0.20% (US 0.34%, Europe 0.15%, Dec 2024); landing pages convert 2.73%, hard paywalls 0.11%, soft 0.011%, ribbons 0.005%; 65.8% view one page/month; registered users are 30x more likely to subscribe. Quote: "30x" — https://nynewspapers.com/wp-content/uploads/2025/04/Mar2025_NYPA_Benchmarks_Belyus.pdf (fetched 2026-12-05)
- 52% of monthly subscribers remain at 4 months, 24% in Europe at 13 months, and about 68% of annual subscribers remain; report revenue per 1,000 uniques. Quote: "52% of monthly subscribers remain at 4 months" — https://piano.io/marketing/content/subscription-performance-benchmarks-2024 (fetched 2026-12-05)
