# robots.txt, sitemap.xml, and llms.txt — every WEB pal needs all three

Pick ONE of the two patterns below. Pattern A is simpler and has no
PalBuilder-manifest dependency; use it unless you already have a `pages`/`datalists` structure
that makes Pattern B's data-driven sitemap worth the setup.

### Pattern A — handle it directly in the workflow (no pal.json page needed)

Intercept these hrefs at the very top of `run()`, **before** any route switch — on test/stage
instances every path falls through to the workflow, so without this intercept a request for
`/robots.txt` renders the homepage HTML instead (this exact bug showed up as 305 Lighthouse
parse errors in production).

```js
var c;

function run(controller) {
    c = controller;
    var crawler = serveCrawlerFile();
    if (crawler != null) { return crawler; }
    // ...normal route switch...
}

function serveCrawlerFile() {
    var href = c.getHref();
    if (href == null) { return null; }
    var q = href.indexOf("?");
    if (q >= 0) { href = href.substring(0, q); }

    if (href.indexOf("robots.txt") >= 0) {
        var robots = c.createAjaxResponse(
            "User-agent: *\nAllow: /\nSitemap: https://YOUR-DOMAIN/sitemap.xml\n",
            false);
        robots.setContentType("text/plain");           // required — see note below
        return robots;
    }

    if (href.indexOf("sitemap.xml") >= 0) {
        var base = "https://YOUR-DOMAIN/";
        // One entry per indexable page: "path|lastmod". The home page is the empty path.
        // lastmod = the date of the last significant change to THAT page, typed by hand.
        var entries = ["|2026-11-03", "page-one.html|2026-12-01", "page-two.html|2026-09-14"];
        var xml = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n";
        for (var i = 0; i < entries.length; i++) {
            var parts = entries[i].split("|");
            xml += "<url><loc>" + base + parts[0] + "</loc><lastmod>" + parts[1] + "</lastmod></url>\n";
        }
        xml += "</urlset>\n";
        var sitemap = c.createAjaxResponse(xml, false);
        sitemap.setContentType("application/xml");     // required — see note below
        return sitemap;
    }
    return null;
}
```

**`setContentType` is not optional.** Served with the default `text/html`, a browser/crawler
parses `<url>`/`<loc>` as unknown HTML tags and shows bare text instead of a real sitemap — use
`text/plain` for robots.txt and `application/xml` for sitemap.xml.

### Pattern B — data-driven via pal.json page entries

Register `robots.txt` as a **Page** in `pal.json` with
`"palType": "palTypeRobots"`, `"contentType": "text/plain"`. Route to them with
`c.getPage("robots")` / `c.getPage("llms")`. For the sitemap, register a **Fragment** with
`"palType": "palTypeServiceRequest"` (e.g. `sitemap.html`) holding:

```html
<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<c:list name="sitemap" id="s">
<url><loc>${s.page}</loc><c:if test="${not empty s.lastMod}"><lastmod>${s.lastMod}</lastmod></c:if></url>
</c:list>
</urlset>
```

driven by a `datasets`/`datalists` entry named `sitemap` (columns: `page`, `lastMod`) — one
row per indexable route, including dynamic routes like blog posts. `page` is the path without a
leading slash (empty for the home page), and `lastMod` is that row's own `YYYY-MM-DD` date. Read
the rendered `/sitemap.xml` after the push: each URL must show its own date, or no `<lastmod>` at
all. Serve it from the workflow:

```js
function getSitemap() {
    var ajax = c.createAjaxResponse(pal.getServiceFragment("sitemap"), true);
    var list = pal.getDataList("sitemap").copy("sitemap");
    for (var i = 0; i < list.getRecordCount(); i++) {
        list.getRecord(i).set("page", getBaseUrl() + list.getRecord(i).getDefaultValue("page", "", true));
    }
    ajax.addDataList(list);
    ajax.setContentType("text/xml");
    return ajax;
}
```

Use this pattern when pages/posts are added dynamically (e.g. a blog) — the datalist grows
without touching workflow code, unlike Pattern A's hardcoded `entries` array. The code
that saves a post must also write its `lastMod`.

Serve `/llms.txt` the same way as robots.txt in whichever pattern you chose above; content and AI-crawler rules live in the `seo-geo` skill.

### Sitemap content rules

- **List only canonical, indexable pages.** Each `<loc>` is exactly the page's canonical URL: same
  scheme, host (`www` or not), path, and `.html`. The home page is `https://YOUR-DOMAIN/`, not
  `/index.html`. Use the same form in `og:url` and internal links.
- **Leave out** pages with `noindex`, redirected or deleted URLs, `?` variants, and test-instance URLs.
- **`<lastmod>` must be true or absent.** Google uses it only when it is consistently accurate. Use the
  date of the last significant change: main content, structured data, or links. A new copyright
  year or a style change does not count. Never use the current date or the publish date for every URL.
- **Format:** `YYYY-MM-DD`. If you add a time, you must add a timezone (`2026-12-01T09:30:00-07:00`).
- **Do not add `<priority>` or `<changefreq>`.** Google ignores both.
- Escape `&` as `&amp;` in every URL. Limit: 50,000 URLs or 50 MB for each file; above that, split the
  file and serve a `<sitemapindex>`.

### When to update the sitemap

Make the sitemap edit in the same change as the page edit:

| Change | Sitemap edit |
|---|---|
| New indexable page | Add its canonical URL with today's date |
| Significant edit to a page | Change `lastmod` for that URL only |
| Style, layout, or typo edit | None |
| Page deleted | Remove the URL; serve 404 or 410 (below) |
| URL changed | Replace the old URL with the new one; serve a 301 (below) |
| Page gets `noindex` | Remove the URL |

Crawlers read the sitemap again on their own. The old Google "ping" URL no longer works. After a
production publish, submit the changed URLs to Bing and other engines with
`pal-growth seo indexnow` (owner-approved). For Google, submit the sitemap once in Search Console, and
again only if its URL changes.

### Real 301 and 404 responses

`c.redirect(url)` takes only a URL, and palsync documents it as a 302 (temporary). For a permanent
move or a missing page, set the status on the response, before the route switch:

```js
function movedPermanently(url) {
    var moved = c.createAjaxResponse("", false);
    moved.setResponseCode(301);
    moved.addResponseHeader("Location", url);
    return moved;
}

function notFound(html) {
    var missing = c.createAjaxResponse(html, false);
    missing.setContentType("text/html");
    missing.setResponseCode(404);
    return missing;
}
```

Do not let an unknown path show the home page with status 200 (a "soft 404"). Check the status with
`curl -sI` on the production URL after the publish.

### robots.txt content checklist

- `User-agent: *` / `Allow: /`. Use `Disallow:` only to save crawling on paths that have no search
  value, such as `/api/`. It does not remove a page from search results.
- **Never use `Disallow:` on a page that has `noindex`** (for example a thank-you page). A crawler that
  cannot fetch the page cannot see the `noindex`.
- **Do not use `Disallow:` on `?` URLs that have a canonical tag.** The crawler must fetch the URL to see
  the canonical.
- **A named group replaces the `*` group.** A crawler obeys only its most specific `User-agent` group, so
  `User-agent: Googlebot` with `Allow: /` cancels every `*` rule for Googlebot. Repeat the shared
  rules in each named group. Google ignores `Crawl-delay`.
- `Sitemap: https://YOUR-DOMAIN/sitemap.xml` line, absolute URL.

`pal_seo_audit` fetches all three files. It also compares the sitemap with each page's canonical,
`noindex`, and robots rules. Fix every ERROR, and review every WARNING.

Sources (checked 2026-12-22): [Google sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap),
[Google robots.txt](https://developers.google.com/search/docs/crawling-indexing/robots/robots_txt),
[Google noindex](https://developers.google.com/search/docs/crawling-indexing/block-indexing),
[Bing sitemaps](https://blogs.bing.com/webmaster/2025/7/Keeping-Content-Discoverable-with-Sitemaps-in-AI-Powered-Search).
