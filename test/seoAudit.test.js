"use strict";
// robots.txt/sitemap.xml/llms.txt audit checks — added after the palbuilder-seo skill rewrite
// (Gifthub Web + V2-OE-Website scan) surfaced that pal_seo_audit had no coverage for these
// files at all, even though both reference pals hit the "homepage HTML served as robots.txt"
// bug live (test/stage instances route every path through the workflow).
const { test } = require("node:test");
const assert = require("node:assert");
const { auditRobotsTxt, auditSitemapXml, auditCrawlerFile, auditHtml } = require("../src/core/seoAudit");

function severities(findings) { return findings.map(f => f.severity + ":" + f.rule); }

test("auditRobotsTxt: clean file passes", () => {
    const body = "User-agent: *\nAllow: /\nSitemap: https://example.com/sitemap.xml\n";
    assert.deepEqual(auditRobotsTxt(body, "text/plain"), []);
});

test("auditRobotsTxt: homepage-HTML fallthrough is the one error reported", () => {
    const body = "<!doctype html><html><head><title>Home</title></head><body>Hi</body></html>";
    const findings = auditRobotsTxt(body, "text/html");
    assert.deepEqual(severities(findings), ["error:robotsFallthrough"]);
});

test("auditRobotsTxt: missing User-agent and Sitemap lines flagged", () => {
    const findings = auditRobotsTxt("Allow: /\n", "text/plain");
    assert.ok(findings.some(f => f.rule === "robotsMissingUserAgent" && f.severity === "error"));
    assert.ok(findings.some(f => f.rule === "robotsNoSitemapLine" && f.severity === "warn"));
});

test("auditRobotsTxt: relative Sitemap: line is an error", () => {
    const body = "User-agent: *\nAllow: /\nSitemap: /sitemap.xml\n";
    const findings = auditRobotsTxt(body, "text/plain");
    assert.ok(findings.some(f => f.rule === "robotsSitemapRelative" && f.severity === "error"));
});

test("auditRobotsTxt: wrong content-type is a warning, not an error", () => {
    const body = "User-agent: *\nAllow: /\nSitemap: https://example.com/sitemap.xml\n";
    const findings = auditRobotsTxt(body, "text/html");
    assert.deepEqual(severities(findings), ["warn:robotsContentType"]);
});

test("auditSitemapXml: clean file passes", () => {
    const body = "<?xml version=\"1.0\"?><urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">" +
        "<url><loc>https://example.com/</loc></url></urlset>";
    assert.deepEqual(auditSitemapXml(body, "application/xml"), []);
});

test("auditSitemapXml: homepage-HTML fallthrough is the one error reported", () => {
    const body = "<!doctype html><html><body>Hi</body></html>";
    const findings = auditSitemapXml(body, "text/html");
    assert.deepEqual(severities(findings), ["error:sitemapFallthrough"]);
});

test("auditSitemapXml: missing urlset and empty list both flagged", () => {
    const findings = auditSitemapXml("<?xml version=\"1.0\"?><foo></foo>", "application/xml");
    assert.ok(findings.some(f => f.rule === "sitemapMissingUrlset"));
    assert.ok(findings.some(f => f.rule === "sitemapEmpty"));
});

test("auditSitemapXml: text/xml content-type is accepted (not just application/xml)", () => {
    const body = "<?xml version=\"1.0\"?><urlset><url><loc>https://example.com/</loc></url></urlset>";
    assert.deepEqual(auditSitemapXml(body, "text/xml"), []);
});

test("auditCrawlerFile: 404 on a required file is an error", () => {
    const findings = auditCrawlerFile("robots", "robots.txt", { status: 404, html: "" }, true);
    assert.deepEqual(severities(findings), ["error:robotsMissing"]);
});

test("auditCrawlerFile: 404 on llms.txt (optional) is only a warning", () => {
    const findings = auditCrawlerFile("llms", "llms.txt", { status: 404, html: "" }, false);
    assert.deepEqual(severities(findings), ["warn:llmsMissing"]);
});

test("auditCrawlerFile: llms.txt present (200) has no checks beyond presence", () => {
    const findings = auditCrawlerFile("llms", "llms.txt", { status: 200, html: "# Anything" }, false);
    assert.deepEqual(findings, []);
});

// ---- auditHtml: newer on-page checks (all warnings) ----

function htmlWarnings(result, rule) {
    return result.findings.filter(f => f.rule === rule && f.severity === "warn");
}
function passedRule(result, rule) {
    return result.passed.some(p => p.rule === rule);
}

test("auditHtml htmlLang: missing lang warns, declared lang passes", () => {
    const missing = auditHtml("<html><body><p>x</p></body></html>");
    assert.equal(htmlWarnings(missing, "htmlLang").length, 1);
    const declared = auditHtml("<html lang=\"en\"><body><p>x</p></body></html>");
    assert.equal(htmlWarnings(declared, "htmlLang").length, 0);
    assert.ok(passedRule(declared, "htmlLang"));
});

test("auditHtml robotsNoindex: noindex warns, index passes", () => {
    const blocked = auditHtml("<html lang=\"en\"><head><meta name=\"robots\" content=\"noindex, follow\"/></head><body></body></html>");
    assert.equal(htmlWarnings(blocked, "robotsNoindex").length, 1);
    const indexable = auditHtml("<html lang=\"en\"><head><meta name=\"robots\" content=\"index, follow\"/></head><body></body></html>");
    assert.equal(htmlWarnings(indexable, "robotsNoindex").length, 0);
    assert.ok(passedRule(indexable, "robotsNoindex"));
});

test("auditHtml canonicalMultiple: two canonicals warn, one passes", () => {
    const two = auditHtml("<html lang=\"en\"><head>" +
        "<link rel=\"canonical\" href=\"https://example.com/a\"/>" +
        "<link rel=\"canonical\" href=\"https://example.com/b\"/>" +
        "</head><body></body></html>");
    assert.equal(htmlWarnings(two, "canonicalMultiple").length, 1);
    const one = auditHtml("<html lang=\"en\"><head><link rel=\"canonical\" href=\"https://example.com/a\"/></head><body></body></html>");
    assert.equal(htmlWarnings(one, "canonicalMultiple").length, 0);
    assert.ok(passedRule(one, "canonicalMultiple"));
});

test("auditHtml headingSkip: h1 to h3 warns, sequential headings pass", () => {
    const skip = auditHtml("<html lang=\"en\"><body><h1>Top</h1><h3>Skipped</h3></body></html>");
    assert.equal(htmlWarnings(skip, "headingSkip").length, 1);
    const clean = auditHtml("<html lang=\"en\"><body><h1>Top</h1><h2>Next</h2><h3>Then</h3></body></html>");
    assert.equal(htmlWarnings(clean, "headingSkip").length, 0);
    assert.ok(passedRule(clean, "headingSkip"));
});

test("auditHtml jsonLdInvalid: broken JSON and missing @type warn, valid block passes", () => {
    const broken = auditHtml("<html lang=\"en\"><head>" +
        "<script type=\"application/ld+json\">{ not json }</script>" +
        "<script type=\"application/ld+json\">{\"@context\":\"https://schema.org\"}</script>" +
        "</head><body></body></html>");
    const brokenFindings = htmlWarnings(broken, "jsonLdInvalid");
    assert.equal(brokenFindings.length, 1);
    assert.match(brokenFindings[0].message, /block 1 is not valid JSON[\s\S]*block 2 has no @type/);
    const valid = auditHtml("<html lang=\"en\"><head><script type=\"application/ld+json\">" +
        "{\"@context\":\"https://schema.org\",\"@type\":\"WebSite\"}</script></head><body></body></html>");
    assert.equal(htmlWarnings(valid, "jsonLdInvalid").length, 0);
    assert.ok(passedRule(valid, "jsonLdInvalid"));
});

test("auditHtml imgDimensions: missing width/height warns, both present pass", () => {
    const missing = auditHtml("<html lang=\"en\"><body><img src=\"../Images/a.jpg\" alt=\"A\"/></body></html>");
    assert.equal(htmlWarnings(missing, "imgDimensions").length, 1);
    const sized = auditHtml("<html lang=\"en\"><body><img src=\"../Images/a.jpg\" alt=\"A\" width=\"800\" height=\"600\"/></body></html>");
    assert.equal(htmlWarnings(sized, "imgDimensions").length, 0);
    assert.ok(passedRule(sized, "imgDimensions"));
});

test("auditHtml thinContent: under 150 words warns, 150+ words pass", () => {
    const thin = auditHtml("<html lang=\"en\"><body><p>Short page.</p></body></html>");
    assert.equal(htmlWarnings(thin, "thinContent").length, 1);
    const full = auditHtml("<html lang=\"en\"><body><p>" + Array(160).fill("word").join(" ") + "</p></body></html>");
    assert.equal(htmlWarnings(full, "thinContent").length, 0);
    assert.ok(passedRule(full, "thinContent"));
});

test("auditHtml webpImage: .webp in img src or source srcset warns, JPG/PNG pass", () => {
    const webp = auditHtml("<html lang=\"en\"><body><picture>" +
        "<source srcset=\"../Images/hero-800.webp 800w, ../Images/hero-1600.webp?v=2 1600w\"/>" +
        "<img src=\"../Images/hero.WEBP\" alt=\"Hero\"/></picture></body></html>");
    const found = htmlWarnings(webp, "webpImage");
    assert.equal(found.length, 1);
    assert.match(found[0].message, /^3 image source/);
    const jpg = auditHtml("<html lang=\"en\"><body><img src=\"../Images/webpage.jpg\" alt=\"A\"/></body></html>");
    assert.equal(htmlWarnings(jpg, "webpImage").length, 0);
    assert.ok(passedRule(jpg, "webpImage"));
});

test("auditHtml jsLink: javascript: hrefs warn, plain hrefs pass", () => {
    const js = auditHtml("<html lang=\"en\"><body><nav>" +
        "<a href=\"javascript:nx.go('x9f')\">Services</a><a href=' JavaScript:void(0)'>About</a>" +
        "</nav></body></html>");
    const found = htmlWarnings(js, "jsLink");
    assert.equal(found.length, 1);
    assert.match(found[0].message, /^2 <a> link/);
    const plain = auditHtml("<html lang=\"en\"><body><a href=\"services.html\">Services</a></body></html>");
    assert.equal(htmlWarnings(plain, "jsLink").length, 0);
    assert.ok(passedRule(plain, "jsLink"));
});

// ---- sitemap entries and the sitemap / page / robots cross-check ----
const { crossCheckSitemap, runSeoAudit } = require("../src/core/seoAudit");
const NOW = Date.parse("2026-12-22T12:00:00Z");
const sm = entries => "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">" +
    entries.map(([loc, lastmod]) => "<url><loc>" + loc + "</loc>" + (lastmod === undefined ? "" : "<lastmod>" + lastmod + "</lastmod>") + "</url>").join("") + "</urlset>";
const smRules = entries => severities(auditSitemapXml(sm(entries), "application/xml", { now: NOW }));

test("auditSitemapXml: accurate per-page lastmod values pass, with and without a time", () => {
    assert.deepEqual(smRules([["https://e.com/", "2026-12-01"], ["https://e.com/a.html", "2026-11-02T09:30:00-07:00"], ["https://e.com/b.html?x=1&amp;y=2"]]), []);
});

test("auditSitemapXml: a sitemap index is a valid root", () => {
    const body = "<sitemapindex xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\"><sitemap><loc>https://e.com/s1.xml</loc></sitemap></sitemapindex>";
    assert.deepEqual(auditSitemapXml(body, "application/xml"), []);
});

test("auditSitemapXml: relative URL and raw ampersand are errors", () => {
    assert.deepEqual(smRules([["/a.html"]]), ["error:sitemapLocRelative"]);
    assert.deepEqual(smRules([["https://e.com/?a=1&b=2"]]), ["error:sitemapUnescaped"]);
});

test("auditSitemapXml: over 50,000 URLs is an error", () => {
    const many = Array.from({ length: 50001 }, (_, i) => ["https://e.com/" + i]);
    assert.deepEqual(smRules(many), ["error:sitemapTooLarge"]);
});

test("auditSitemapXml: duplicate URLs and mixed origins are warnings", () => {
    assert.deepEqual(smRules([["https://e.com"], ["https://e.com/"]]), ["warn:sitemapDuplicate"]);
    assert.deepEqual(smRules([["https://e.com/"], ["https://www.e.com/a.html"]]), ["warn:sitemapMixedHosts"]);
});

test("auditSitemapXml: unreadable, future, and identical lastmod values are warnings", () => {
    for (const bad of ["", "12/01/2026", "2026-12-01T09:30:00", "2026-02-31T00:00", "${lastMod}"]) {
        assert.deepEqual(smRules([["https://e.com/", bad]]), ["warn:sitemapLastmodInvalid"], bad);
    }
    assert.deepEqual(smRules([["https://e.com/", "2027-01-05"]]), ["warn:sitemapLastmodFuture"]);
    const same = ["", "a.html", "b.html"].map(p => ["https://e.com/" + p, "2026-12-18"]);
    assert.deepEqual(smRules(same), ["warn:sitemapLastmodIdentical"]);
    assert.deepEqual(smRules(same.slice(0, 2)), []);
});

const cross = (locs, robots, pages) => crossCheckSitemap(sm(locs.map(l => [l])), robots, pages).map(f => f.rule);

test("crossCheckSitemap: matching pages pass, and a bare-domain canonical equals the home URL", () => {
    assert.deepEqual(cross(["https://e.com/", "https://e.com/a.html"], "User-agent: *\nAllow: /\n",
        [{ page: "index.html", canonical: "https://e.com" }, { page: "a.html", canonical: "https://e.com/a.html" }, { page: "thanks.html", noindex: true }]), []);
    // No canonical: index.html counts as the home page.
    assert.deepEqual(cross(["https://e.com/"], "", [{ page: "index.html", canonical: null }]), []);
});

test("crossCheckSitemap: a canonical on the test host is not compared with production", () => {
    assert.deepEqual(cross(["https://e.com/a.html"], "", [{ page: "a.html", canonical: "https://test.cloudpiston.com/x/a.html" }]), []);
});

test("crossCheckSitemap: non-canonical, noindex, and missing pages are flagged", () => {
    assert.deepEqual(cross(["https://e.com/index.html"], "", [{ page: "index.html", canonical: "https://e.com/" }]), ["sitemapNotCanonical"]);
    assert.deepEqual(cross(["https://e.com/a.html"], "", [{ page: "a.html", canonical: "https://e.com/a.html", noindex: true }]), ["sitemapNoindex"]);
    assert.deepEqual(cross(["https://e.com/"], "", [{ page: "b.html", canonical: "https://e.com/b.html" }]), ["sitemapMissingPage"]);
    // www and bare hosts are different URLs.
    assert.deepEqual(cross(["https://e.com/b.html"], "", [{ page: "b.html", canonical: "https://www.e.com/b.html" }]), ["sitemapNotCanonical"]);
});

test("crossCheckSitemap: robots.txt conflicts are flagged for the group Googlebot obeys", () => {
    const pages = [{ page: "thanks.html", noindex: true }];
    const star = "User-agent: *\nAllow: /\nDisallow: /thanks.html\nDisallow: /p*.html$\n";
    assert.deepEqual(cross(["https://e.com/"], star, pages), ["robotsHidesNoindex"]);
    assert.deepEqual(cross(["https://e.com/price.html"], star, []), ["sitemapRobotsBlocked"]);
    assert.deepEqual(cross(["https://e.com/price.html"], star + "User-agent: Googlebot\nAllow: /\n", pages), []);
});

test("runSeoAudit: cross-check findings reach the sitemap report and the warning total", async t => {
    const fs = require("fs"), os = require("os"), path = require("path");
    const ws = fs.mkdtempSync(path.join(os.tmpdir(), "seo-audit-"));
    t.after(() => fs.rmSync(ws, { recursive: true, force: true }));
    fs.writeFileSync(path.join(ws, "pal.json"), JSON.stringify({ pages: { entry: [{ string: "index.html" }, { string: "b.html" }, { string: "robots" }] } }));
    const page = canonical => "<!doctype html><html><head><link rel=\"canonical\" href=\"" + canonical + "\"/></head><body><h1>x</h1></body></html>";
    const audit = async locs => {
        const files = {
            "robots.txt": ["text/plain", "User-agent: *\nAllow: /\nSitemap: https://e.com/sitemap.xml\n"],
            "sitemap.xml": ["application/xml", sm(locs.map(l => [l]))],
            "llms.txt": ["text/plain", "# x"], "robots": ["text/plain", "User-agent: *\n"],
            "index.html": ["text/html", page("https://e.com/")], "b.html": ["text/html", page("https://e.com/b.html")]
        };
        const inst = { opened: true, fetchPath: async p => ({ url: "https://test.x/" + p, status: 200, contentType: files[p][0], html: files[p][1] }) };
        return runSeoAudit({}, "g", {}, ws, { lighthouse: false, deps: { openInstanceSession: async () => inst } });
    };
    const good = await audit(["https://e.com/", "https://e.com/b.html"]);
    const bad = await audit(["https://e.com/"]);
    assert.deepEqual(good.crawlerFiles.sitemap.findings, []);
    assert.deepEqual(severities(bad.crawlerFiles.sitemap.findings), ["warn:sitemapMissingPage"]);
    assert.equal(bad.warnings, good.warnings + 1);
    assert.equal(bad.errors, good.errors);
});
