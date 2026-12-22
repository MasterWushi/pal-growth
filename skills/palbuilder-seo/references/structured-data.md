# JSON-LD structured data — match the @type to the page, not one block for the whole site

Locked schema per blueprint lives in `.agents/growth-templates/BLUEPRINTS.md`; each page type's schema matrix is worksheet G2.6 in `.agents/growth-templates/WORKSHEETS.template.md`. This file keeps the `@type`-per-page table and the PalBuilder head specifics.

Put ONE `<script type="application/ld+json">` block in the page `<head>` (or one `schemaText` payload var in the templated pattern). The mistake to avoid: dropping the same generic `Organization` block onto every page. Pick the type that actually describes that page:

| Page kind | `@type` | Notes |
|---|---|---|
| Home | `Organization` + your product, combined via `@graph` | |
| About | `AboutPage` with a `mainEntity` describing the product | |
| Features/product | `WebPage` with `about` (the product) + `mainEntity: ItemList` of features | Add `breadcrumb: BreadcrumbList` on any non-home page that sits under a section |
| FAQ | `FAQPage` with `mainEntity: [Question/acceptedAnswer, ...]` using the REAL on-page Q&A | Don't invent questions not shown to users. Google stopped FAQ rich results in May 2026: the markup is valid, but promise no Google rich result |
| Blog index | `Blog` with a `publisher` | |
| Blog post | `og:type="article"` + per-post meta (`article:author`, `article:published_time`) | JSON-LD `@type: Article` optional but the OG article tags are the minimum |
| Contact/support | `ContactPage` | |
| Signup/get-started | `WebPage` with a `potentialAction: RegisterAction` | |

Rules that don't change regardless of type:
- Every URL inside JSON-LD is absolute (the og:image/og:url absolute-URL trap applies here too).
- JSON-LD is real JSON — double quotes, no trailing commas, no comments.
- In the templated pattern, store each page's JSON-LD as raw JSON text in its own `scripts/schema/<page>.js` file and load it with `pal.getScript("schema/<page>")` — keeps the workflow's route switch readable and lets you diff schema changes independently of routing.
