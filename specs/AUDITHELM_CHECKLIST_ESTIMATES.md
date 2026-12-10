# estimateHours proposal (140 items, one typical small site)

First default values, accepted by the owner. Unit: decimal hours, multiples of 0.25 h.

## Rule: default hours

Site-size assumption: one small site, under 200 URLs, one language, one known platform, one person doing one pass. Waiting time is not counted.

| Group | Range per item | Basis |
|---|---|---|
| Phase A. Stage 0: Onboard | 0.25-1 h | Decisions and account set-up |
| Phase A. Stage 1: Technical | 0.5-3 h | Fix and test one technical issue; 2.75-3 h for speed, JavaScript, and move items |
| Phase A. Stage 2: Entity and trust | 0.5-2 h | Write or add pages, structured data, and profiles |
| Phase A. Stage 3: Architecture | 1-2 h | Keyword and link-map work |
| Phase A. Stage 4: Content | 0.5-1 h per check; 5.5 h for the free tool (G4.15) | Check one page set; build one tool |
| Phase A. Stage 5: Authority | 0.25-3 h; 5.5 h for the first data asset (G5.3) | Link routines and audits; build one data asset |
| Phase A. Stage 6: Measure and maintain | 0.25-3 h | Set-up and agreements; G6.2 and G6.3 are verify-only (0.75 h) |
| Phase B. Monthly cycle (every month) | 0.25-3 h | Work for one month; 9 h per month in total |
| Phase C. Quarterly cycle (every 90 days) | 1-3 h; 5.5 h for a new asset or tool (Q6) | Audit work for one quarter |
| A.1 Local service business | 0.25-3 h | Profile, page, and citation work |
| A.2 B2B and SaaS | 1.5-5.5 h | Page builds; 5.5 h for a free tool |
| A.3 B2C SaaS | 0.75-5.5 h | Page builds; 5.5 h for a free tool |
| A.4 Professional services | 0.25-1 h | Rule checks and records |
| A.5 Publisher, media, and content sites | 0.75-3 h | Article, ad, and syndication checks |
| A.6 Other or mixed business types (generic) | none | No items |
| A.7 Multilingual and multi-region sites | 1-3 h | Per language set; assumes 2 languages |
| A.8 Events, hospitality, marketplaces, nonprofits, and education | 0.25-1.5 h | Choose a type, then apply its rules |

Values are the first draft reduced by 30 percent and rounded to the nearest 0.25 h. Flag notes keep the old, unreduced ranges.


## Phase A. Stage 0: Onboard (total 6.75 h)

| ID | Item | estimateHours | Flag |
|---|---|---|---|
| G0.1 | Write the business profile | 0.75 |  |
| G0.2 | Agree the primary conversion and how you count it | 0.5 |  |
| G0.3 | Set up Google Search Console for the whole domain | 0.5 |  |
| G0.4 | Set up Bing Webmaster Tools | 0.25 |  |
| G0.5 | Save a baseline before you change anything | 1 |  |
| G0.6 | Write down the words customers really use | 1 |  |
| G0.7 | Choose your real search competitors | 1 |  |
| G0.8 | List every account and name two owners for each | 0.75 |  |
| G0.9 | Write your conversion guardrails | 0.5 |  |
| G0.10 | Record legal limits before work starts | 0.5 |  |

## Phase A. Stage 1: Technical (total 29 h)

| ID | Item | estimateHours | Flag |
|---|---|---|---|
| G1.1 | Put the page text in the code that the server sends | 1.5 | Assumes a server-rendered CMS; a JS-only app needs a rebuild (days). |
| G1.2 | Review robots.txt and record your crawler decisions | 0.75 |  |
| G1.3 | Test that crawlers can reach the site | 0.5 |  |
| G1.4 | Make every version of the site address go to one address | 1 |  |
| G1.5 | Fix the canonical tag on every page | 1.5 |  |
| G1.6 | Clean the sitemap and submit it | 1 |  |
| G1.7 | Fix broken links, redirect chains, and soft 404s | 1.75 | Assumes under 200 URLs; scales with link count. |
| G1.8 | Remove stray noindex and staging pages from search | 1 |  |
| G1.9 | Pass the mobile speed scores on real visitor data | 2.75 | Assumes fixes are image/font/script tweaks; heavy themes or ad scripts can take 15+ h. |
| G1.10 | Turn on discovery tools | 0.75 |  |
| G1.11 | Clear the known traps for your platform | 1.5 | Depends on platform (Wix, Shopify, WordPress...). Assumes one known platform. |
| G1.12 | Make mobile and desktop pages match | 1 |  |
| G1.13 | Stop JavaScript hiding your main content | 2 | Assumes a few widgets; framework-wide client rendering is out of scope. |
| G1.14 | Serve every page over HTTPS | 0.75 |  |
| G1.15 | Keep security reports clean and name one owner | 0.5 |  |
| G1.16 | Map every old address to a new address during a move | 2.75 | Only applies in a migration; assumes under 100 URLs. Zero if no move. |
| G1.17 | Check results after a move for eight weeks | 2 | Effort is spread over 8 weeks (about 3 check-ins); only in a migration. |
| G1.18 | Fix hreflang tags on multi-language sites | 2 | Only for multi-language sites; assumes 2 languages. |
| G1.19 | Make every list page reachable | 1 |  |
| G1.20 | Stop filter pages wasting the crawl | 1.5 | Only sites with filters or faceted URLs; else near 0. |
| G1.21 | Make images and video findable | 1.5 |  |

## Phase A. Stage 2: Entity and trust (total 10.5 h)

| ID | Item | estimateHours | Flag |
|---|---|---|---|
| G2.1 | Publish complete trust pages | 2 |  |
| G2.2 | Give every author a real page | 1.5 |  |
| G2.3 | Add connected structured data to your pages | 2 |  |
| G2.4 | Claim your brand profiles (Months 0-1) | 1.5 |  |
| G2.5 | Keep your brand facts the same everywhere | 1 |  |
| G2.6 | Build a schema matrix for each page type | 1 |  |
| G2.7 | Test one live page for each type | 1 |  |
| G2.8 | Set your site name and favicon in search results | 0.5 |  |

## Phase A. Stage 3: Architecture (total 11.75 h)

| ID | Item | estimateHours | Flag |
|---|---|---|---|
| G3.1 | Build the list of money pages | 1 |  |
| G3.2 | Complete the keyword map for each page | 2 |  |
| G3.3 | Check the live top results for weak spots | 1.5 |  |
| G3.4 | Define the first topic cluster and its link map | 1.5 |  |
| G3.5 | Keep priority pages within three clicks and link every page | 1.75 |  |
| G3.6 | Check that links are real links crawlers can follow | 1 |  |
| G3.7 | Audit orphan pages and breadcrumbs each quarter | 1 |  |
| G3.8 | Record the live search features for each target query | 1 |  |
| G3.9 | Check whether two pages compete for the same search | 1 |  |

## Phase A. Stage 4: Content (total 17 h)

| ID | Item | estimateHours | Flag |
|---|---|---|---|
| G4.1 | Check each priority page adds something new | 1.5 | Assumes about 5 priority pages. |
| G4.2 | Name a human author and reviewer on each informational page | 1 |  |
| G4.3 | Check facts and page metadata before publish | 0.75 |  |
| G4.4 | Put a short answer near the top of each page | 1 |  |
| G4.5 | Match each title to its H1 and keep titles in range | 1 |  |
| G4.6 | Link each new page on its publish day | 0.25 |  |
| G4.7 | Plan one useful free tool for the client | 1 |  |
| G4.8 | Avoid scaled low-value pages | 0.75 |  |
| G4.9 | Check titles and search snippets on mobile and desktop | 0.75 |  |
| G4.10 | Check images and video on each page | 0.75 |  |
| G4.11 | Write a complete brief for each planned page | 1 |  |
| G4.12 | Set a review date and a decay owner for each priority page | 0.75 |  |
| G4.13 | Record a qualified review on health and money pages | 0.75 |  |
| G4.14 | Have a person sign off every AI-assisted page | 0.25 |  |
| G4.15 | Launch the free tool in Month 6 | 5.5 | Includes building a small tool; ranges 4-40 h by tool. |

## Phase A. Stage 5: Authority (total 15 h)

| ID | Item | estimateHours | Flag |
|---|---|---|---|
| G5.1 | Claim and complete all brand profiles for the client type | 2 |  |
| G5.2 | Set up a journalist source-request routine | 0.75 |  |
| G5.3 | Publish the first original data asset and pitch it | 5.5 | Original data asset: 4-30 h by research depth; assumes a survey or internal data set. |
| G5.4 | Vet every new link source and log the result | 0.25 |  |
| G5.5 | Build a steady pace of new relevant links | 2.75 | Assumes one month of outreach; real pace is ongoing. |
| G5.6 | Remove risky paid placements from the link profile | 1.5 |  |
| G5.7 | Audit the backlink profile and record the results | 1.5 |  |
| G5.8 | Keep disavow and manual-action records | 0.75 |  |

## Phase A. Stage 6: Measure and maintain (total 7.75 h)

| ID | Item | estimateHours | Flag |
|---|---|---|---|
| G6.1 | Set up the full reporting stack | 2.75 |  |
| G6.2 | Run the monthly cycle for three months (after month 3) | 0.75 | Assumes this is a verify-only item. The real work is the M items; do not double count. |
| G6.3 | Complete the first quarterly cycle (after month 3) | 0.75 | Same as G6.2 (verify-only; real work is in the Q items). |
| G6.4 | Agree the update response rule with the client in writing | 0.75 |  |
| G6.5 | Archive the raw monthly data with dates | 0.75 |  |
| G6.6 | Keep the tool register current | 0.75 |  |
| G6.7 | Have a second person check each scorecard before it is sent | 0.25 |  |
| G6.8 | Agree response targets with the client in writing | 0.75 |  |
| G6.9 | Record the AI settings and data-fault dates in each report | 0.25 |  |

## Phase B. Monthly cycle (every month) (total 9 h)

| ID | Item | estimateHours | Flag |
|---|---|---|---|
| M1 | Publish the planned pages that passed Stage 4 | 2.75 | Assumes 2 planned pages; scales with page count. |
| M2 | Link every new page on its publish day | 0.25 |  |
| M3 | Do the planned off-site work | 2 |  |
| M4 | Check the five Google Search Console reports | 0.75 |  |
| M5 | Refresh 2-5 striking-distance pages | 2 |  |
| M6 | Check Bing Webmaster Tools and its AI Performance report | 0.25 |  |
| M7 | Archive the monthly export, get sign-off, then send the scorecard | 1 |  |

## Phase C. Quarterly cycle (every 90 days) (total 15.75 h)

| ID | Item | estimateHours | Flag |
|---|---|---|---|
| Q1 | Run a full crawl for orphans, 404s, chains, and canonical drift | 1.5 |  |
| Q2 | Fix pages that compete for the same search | 1.5 |  |
| Q3 | Review bot logs and fix the top missing paths | 1.5 | Needs server logs; may be 0 if the host gives none. Assumes logs are available. |
| Q4 | Re-audit top revenue pages and main guides | 2.75 |  |
| Q5 | Run the 20-prompt AI visibility panel and check brand facts | 2 |  |
| Q6 | Publish one new data asset or tool | 5.5 | Data asset or tool: 4-30 h. |
| Q7 | Re-check dated evidence, the tool register, and the update calendar | 1 |  |

## A.1 Local service business (plumber, dentist office with one site, cleaner, contractor) (total 11.25 h)

| ID | Item | estimateHours | Flag |
|---|---|---|---|
| N-L1 | Fill in and verify the Google Business Profile | 1 |  |
| N-L2 | Set up a review routine and reply to every review | 0.75 |  |
| N-L3 | Build one page for each core service | 2.75 | Assumes 3 core services (about 1.25 h each). |
| N-L4 | Make each area page real and useful | 2 |  |
| N-L5 | Make the name, address, and phone match in ten places | 1.75 |  |
| N-L6 | Add `LocalBusiness` structured data that matches the page | 0.75 |  |
| N-L7 | Set the service areas on the profile | 0.25 |  |
| N-L8 | Finish the citation audit and save the sheet | 2 |  |

## A.2 B2B and SaaS (software sold to businesses) (total 19.5 h)

| ID | Item | estimateHours | Flag |
|---|---|---|---|
| N-B1 | Publish the pricing page | 2 |  |
| N-B2 | Build comparison pages from real use | 4.25 |  |
| N-B3 | Publish a free tool | 5.5 | Free tool: 4-40 h by scope. |
| N-B4 | Complete the review-site profiles | 1.5 |  |
| N-B5 | Send docs and marketing pages ready from the server | 2 | Zero if docs are already server-rendered; overlaps G1.1/G1.13. |
| N-B6 | Build one page for each real integration | 2.75 |  |
| N-B7 | Review each templated page set for unique data | 1.5 |  |

## A.3 B2C SaaS (consumer software and apps for individual people) (total 19.75 h)

| ID | Item | estimateHours | Flag |
|---|---|---|---|
| N-C1 | Publish the pricing page with the free and paid plans | 2 |  |
| N-C2 | Build one use-case page for each core job | 2.75 |  |
| N-C3 | Publish a free tool or template | 5.5 | Free tool or template: 4-40 h. |
| N-C4 | Build alternatives pages from real use | 2.75 |  |
| N-C5 | Review each templated page set for unique data | 1.5 |  |
| N-C6 | Keep login screens out of the index | 0.75 |  |
| N-C7 | Complete the review and app-store profiles | 1.5 |  |
| N-C8 | Add correct software structured data | 0.75 |  |
| N-C9 | Test the deep links | 1.5 |  |
| N-C10 | Ask new users how they found the product | 0.75 |  |

## A.4 Professional services (law, medicine and health, finance, accounting, real estate, consulting) (total 6.25 h)

| ID | Item | estimateHours | Flag |
|---|---|---|---|
| N-P1 | Name a licensed author or reviewer on every advice page | 1 |  |
| N-P2 | Check the profession's advertising rules and record them | 1 |  |
| N-P3 | Write a one-page policy for review replies | 0.75 |  |
| N-P4 | Use the most specific correct structured data type | 0.75 |  |
| N-P5 | Follow the profile rules for practitioners and locations | 1 |  |
| N-P6 | Date each advice page and name the reviewer | 0.75 |  |
| N-P7 | Record the governing rule set in the client file | 0.25 |  |
| N-P8 | Show the required disclaimer where readers see it | 0.75 |  |

## A.5 Publisher, media, and content sites (total 10.5 h)

| ID | Item | estimateHours | Flag |
|---|---|---|---|
| N-M1 | Name an author on every article | 1 |  |
| N-M2 | Schedule original assets for next quarter | 1 |  |
| N-M3 | Review thin and overlapping pages and prune them | 2.75 |  |
| N-M4 | Keep CLS at 0.1 or less on article pages with ads | 2.75 | Depends heavily on the ad stack; can be 10+ h. |
| N-M5 | Set up email capture and measure it | 1.5 |  |
| N-M6 | Add valid paywall structured data | 0.75 |  |
| N-M7 | Keep a syndication log for every republished article | 0.75 |  |

## A.6 Other or mixed business types (generic) (total 0 h)

No items in the template. No hours.

## A.7 Multilingual and multi-region sites (total 7.25 h)

| ID | Item | estimateHours | Flag |
|---|---|---|---|
| N-I1 | Complete the `hreflang` set on every version | 2 |  |
| N-I2 | Have a native reader review each language version | 2.75 | Cost is mostly the native reviewer's time; assumes 2 languages and 5 pages. |
| N-I3 | Record the brand facts for each market | 1 |  |
| N-I4 | Show a language switcher on every page | 1.5 |  |

## A.8 Events, hospitality, marketplaces, nonprofits, and education (total 1.75 h)

| ID | Item | estimateHours | Flag |
|---|---|---|---|
| N-X1 | Choose the closest type and record it | 0.25 |  |
| N-X2 | Apply each rule for the chosen type | 1.5 |  |
