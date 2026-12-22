"use strict";
// pal_seo_audit core: fetch the LAST-PUSHED render of a WEB pal (reuses pal_preview's plumbing)
// and run deterministic on-page SEO checks against the actual HTML the server serves.
//
// Why these checks: the first real palsync build (OBE homepage, June 2026) shipped two SEO
// defects a render-audit would have caught — a RELATIVE og:image (social scrapers can't resolve
// it) and raw non-ASCII in meta content attributes (server validation note). This tool makes
// that class of mistake impossible to miss. Checks run on the RENDERED output, so they verify
// what crawlers actually see — not what the source intends.
//
// auditHtml(html, {url}) is pure (offline-testable). Severity:
//   "error" = will materially hurt search/social handling of the page
//   "warn"  = best-practice gap; review it
// Every finding is a full sentence with the fix — built for the least capable agent.
const { runPreview, openInstanceSession } = require("palsync/src/core/preview");
const { runLighthouse, summarizeLighthouse } = require("./lighthouse");
const fs = require("fs");
const path = require("path");

function collectMetas(html) {
    const metas = [];
    const re = /<meta\b[^>]*>/gi;
    let m;
    while ((m = re.exec(html))) {
        const tag = m[0];
        const name = (tag.match(/\bname=["']([^"']*)["']/i) || [])[1];
        const property = (tag.match(/\bproperty=["']([^"']*)["']/i) || [])[1];
        const content = (tag.match(/\bcontent=["']([^"']*)["']/i) || [])[1];
        metas.push({ key: (property || name || "").toLowerCase(), content: content !== undefined ? content : null });
    }
    return metas;
}

function metaContent(metas, key) {
    const hit = metas.find(x => x.key === key.toLowerCase() && x.content != null);
    return hit ? hit.content : null;
}

const ABSOLUTE = /^https?:\/\//i;

// Pure audit of rendered HTML. Returns { findings, passed, errors, warnings }.
function canonicalHrefOf(html) {
    const tag = (html.match(/<link\b[^>]*rel=["']canonical["'][^>]*>/i) || [])[0];
    return tag ? (tag.match(/href=["']([^"']*)["']/i) || [])[1] : null;
}

function auditHtml(html, { url = "" } = {}) {
    const findings = [];
    const passed = [];
    const add = (severity, rule, message) => findings.push({ severity, rule, message });
    const ok = (rule, message) => passed.push({ rule, message });

    const metas = collectMetas(html);

    // ---- title ----
    const title = (html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1];
    const titleText = title ? title.replace(/&#?\w+;/g, "x").trim() : null; // entities count as 1 char-ish
    if (!title || !title.trim()) {
        add("error", "title", "The page has NO <title>. Search results show the title; without one the page is effectively unlisted. Fix: add <title>Primary Keyword — Brand</title> in <head>.");
    } else {
        const len = title.trim().length;
        if (len > 60) add("warn", "titleLength", "The <title> is " + len + " characters — Google truncates around 60. Fix: shorten it; lead with the primary keyword (\"" + title.trim().slice(0, 50) + "…\").");
        else if (len < 15) add("warn", "titleLength", "The <title> is only " + len + " characters — too thin to describe the page. Fix: write 15–60 characters, primary keyword first.");
        else ok("title", "<title> present, " + len + " chars");
    }

    // ---- meta description ----
    const desc = metaContent(metas, "description");
    if (!desc) {
        add("error", "metaDescription", "There is NO meta description. Google writes its own snippet without one, usually worse. Fix: add <meta name=\"description\" content=\"…\" /> in <head>, 50–160 characters, stating the offer plainly.");
    } else {
        const len = desc.length;
        if (len > 160) add("warn", "descriptionLength", "The meta description is " + len + " characters — truncated around 160 in results. Fix: tighten it to 50–160.");
        else if (len < 50) add("warn", "descriptionLength", "The meta description is only " + len + " characters — too thin. Fix: 50–160 characters stating what the page offers and for whom.");
        else ok("metaDescription", "meta description present, " + len + " chars");
    }

    // ---- canonical ----
    const canonicalHref = canonicalHrefOf(html);
    if (!canonicalHref) {
        add("warn", "canonical", "No canonical link. Without it, URL variants (tracking params, http/https) can split ranking signals. Fix: add <link rel=\"canonical\" href=\"https://…absolute page URL…\" /> in <head>.");
    } else if (!ABSOLUTE.test(canonicalHref)) {
        add("error", "canonicalRelative", "The canonical URL is RELATIVE (\"" + canonicalHref + "\"). Canonicals must be absolute. Fix: use the full https:// URL of this page.");
    } else ok("canonical", "canonical present and absolute");

    // ---- duplicate canonicals ----
    const canonicalTags = html.match(/<link\b[^>]*rel=["']canonical["'][^>]*>/gi) || [];
    if (canonicalTags.length > 1) {
        const hrefs = canonicalTags.map(t => (t.match(/href=["']([^"']*)["']/i) || [])[1] || "(no href)").slice(0, 5);
        add("warn", "canonicalMultiple", "The page has " + canonicalTags.length + " canonical links (" + hrefs.join(", ") + "). Search engines may ignore all of them. Fix: keep exactly ONE <link rel=\"canonical\"> pointing at this page's absolute URL.");
    } else if (canonicalTags.length === 1) ok("canonicalMultiple", "exactly one canonical link");

    // ---- Open Graph + twitter ----
    const OG_REQUIRED = ["og:title", "og:description", "og:image", "og:url", "og:type"];
    const missingOg = OG_REQUIRED.filter(k => !metaContent(metas, k));
    if (missingOg.length) {
        add("warn", "ogMissing", "Missing Open Graph tag(s): " + missingOg.join(", ") + ". Links shared on social/chat render without a proper card. Fix: add each as <meta property=\"og:…\" content=\"…\" /> in <head>.");
    } else ok("openGraph", "all 5 core og: tags present");
    for (const k of ["og:image", "og:url"]) {
        const v = metaContent(metas, k);
        if (v && !ABSOLUTE.test(v)) {
            add("error", "ogRelative", k + " is RELATIVE (\"" + v + "\"). Social scrapers fetch these from THEIR servers — a relative URL cannot resolve and the card shows no image/link. Fix: use the full absolute URL (e.g. https://webpals.cloudpiston.com/nx-ref/Images/…).");
        }
    }
    if (!metaContent(metas, "twitter:card")) {
        add("warn", "twitterCard", "No twitter:card meta. X/Twitter shares render as bare links. Fix: add <meta name=\"twitter:card\" content=\"summary_large_image\" />.");
    } else ok("twitterCard", "twitter:card present");

    // ---- non-ASCII in meta content attributes (the live server-note trap) ----
    const nonAscii = metas.filter(x => x.content && /[^\x00-\x7F]/.test(x.content));
    if (nonAscii.length) {
        add("warn", "nonAsciiMeta", "Non-ASCII character(s) (e.g. an em-dash —) inside meta content attribute(s): " +
            nonAscii.map(x => x.key).filter(Boolean).slice(0, 5).join(", ") +
            ". The PalBuilder server flags this (\"non ASCII attribute\") on every save. Fix: entity-encode in attribute values — write &#8212; instead of a literal em-dash. (Body TEXT is fine; only attribute values need this.)");
    }

    // ---- H1 ----
    const h1s = html.match(/<h1[\s>]/gi) || [];
    if (h1s.length === 0) add("error", "h1", "The page has NO <h1>. The H1 is the page's one headline for crawlers and readers. Fix: exactly one <h1> stating the page's primary topic.");
    else if (h1s.length > 1) add("warn", "h1", "The page has " + h1s.length + " <h1> elements — there should be exactly ONE. Fix: keep the main headline as <h1>; demote the others to <h2>.");
    else ok("h1", "exactly one <h1>");

    // ---- heading order ----
    const headingLevels = [];
    const headingRe = /<h([1-6])\b[^>]*>/gi;
    let hm;
    while ((hm = headingRe.exec(html))) headingLevels.push(Number(hm[1]));
    const headingSkips = [];
    for (let i = 1; i < headingLevels.length; i++) {
        if (headingLevels[i] - headingLevels[i - 1] > 1) headingSkips.push("h" + headingLevels[i - 1] + " → h" + headingLevels[i]);
    }
    if (headingSkips.length) {
        add("warn", "headingSkip", "Heading level jumps by more than one (" + headingSkips.slice(0, 3).join(", ") + "). A skipped level breaks the outline screen readers use to navigate. Fix: step down one level at a time (h1 → h2 → h3); style with CSS, not with a bigger tag.");
    } else if (headingLevels.length) ok("headingSkip", "headings step down one level at a time");

    // ---- viewport ----
    if (!metas.some(x => x.key === "viewport")) {
        add("error", "viewport", "No viewport meta — the page is not mobile-friendly in Google's eyes (mobile-first indexing). Fix: add <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\" /> in <head>.");
    } else ok("viewport", "viewport meta present");

    // ---- html lang ----
    const htmlTag = (html.match(/<html\b[^>]*>/i) || [])[0];
    if (!htmlTag || !/\slang=(?:"[^"]+"|'[^']+'|[^\s>]+)/i.test(htmlTag)) {
        add("warn", "htmlLang", "The <html> tag has no lang attribute. Search engines and screen readers use it to know the page language. Fix: write <html lang=\"en\"> (use the page's real language code).");
    } else ok("htmlLang", "<html> declares its language");

    // ---- robots noindex ----
    const robots = metaContent(metas, "robots");
    if (robots && /\bnoindex\b/i.test(robots)) {
        add("warn", "robotsNoindex", "The robots meta contains noindex — search engines will drop this page from results. Fix: remove \"noindex\" from pages meant to rank; keep it only on staging or thank-you pages.");
    } else ok("robotsNoindex", "no noindex directive");

    // ---- structured data ----
    if (!/<script[^>]*type=["']application\/ld\+json["']/i.test(html)) {
        add("warn", "structuredData", "No JSON-LD structured data. Schema markup earns rich results and helps AI/answer engines cite you. Fix: add a <script type=\"application/ld+json\"> block in the PAGE <head> (allowed there — only fragments reject <script>) with Organization or WebSite schema. The palbuilder-seo skill has a copy-paste recipe.");
    } else ok("structuredData", "JSON-LD present");

    // ---- JSON-LD validity ----
    // Runs on rendered HTML, so ${...} template output is already resolved before this sees it.
    const jsonLdBlocks = [];
    const jsonLdRe = /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
    let jm;
    while ((jm = jsonLdRe.exec(html))) jsonLdBlocks.push(jm[1].trim());
    const badJsonLd = [];
    for (let i = 0; i < jsonLdBlocks.length; i++) {
        let data;
        try { data = JSON.parse(jsonLdBlocks[i]); }
        catch (e) { badJsonLd.push("block " + (i + 1) + " is not valid JSON (" + e.message + ")"); continue; }
        const items = Array.isArray(data) ? data : [data];
        for (const item of items) {
            if (!item || typeof item !== "object") { badJsonLd.push("block " + (i + 1) + " is not a JSON object"); break; }
            if (!item["@context"]) { badJsonLd.push("block " + (i + 1) + " has no @context"); break; }
            if (!item["@type"] && !(Array.isArray(item["@graph"]) && item["@graph"].length)) {
                badJsonLd.push("block " + (i + 1) + " has no @type or @graph"); break;
            }
        }
    }
    if (badJsonLd.length) {
        add("warn", "jsonLdInvalid", "JSON-LD problem: " + badJsonLd.join("; ") + ". Search engines cannot read invalid structured data, so rich results are lost. Fix: JSON-LD must be real JSON — double quotes, no trailing commas/comments — with @context and @type (or @graph).");
    } else if (jsonLdBlocks.length) ok("jsonLdInvalid", "JSON-LD parses and has @context + @type/@graph");

    // ---- img alt ----
    const imgs = html.match(/<img\b[^>]*>/gi) || [];
    const noAlt = imgs.filter(t => !/\balt=/i.test(t));
    if (noAlt.length) {
        const srcs = noAlt.map(t => (t.match(/src=["']([^"']*)["']/i) || [])[1] || "(no src)").slice(0, 5);
        add("warn", "imgAlt", noAlt.length + " <img> tag(s) have no alt attribute (" + srcs.join(", ") + (noAlt.length > 5 ? ", …" : "") + "). Images without alt are invisible to image search and screen readers. Fix: add alt=\"describe the image\" (or alt=\"\" if purely decorative).");
    } else if (imgs.length) ok("imgAlt", "all " + imgs.length + " <img> tags have alt");

    // ---- img dimensions (CLS) ----
    const noDims = imgs.filter(t => !(/\bwidth=/i.test(t) && /\bheight=/i.test(t)));
    if (noDims.length) {
        const srcs = noDims.map(t => (t.match(/src=["']([^"']*)["']/i) || [])[1] || "(no src)").slice(0, 5);
        add("warn", "imgDimensions", noDims.length + " <img> tag(s) have no width and height attributes (" + srcs.join(", ") + (noDims.length > 5 ? ", …" : "") + "). Without them the browser reserves no space and the page shifts as images load (CLS — a Core Web Vital). Fix: add the image's real pixel size as width=\"…\" height=\"…\"; control display size with CSS instead.");
    } else if (imgs.length) ok("imgDimensions", "all " + imgs.length + " <img> tags declare width and height");

    // ---- .webp images (PalBuilder serves .webp as text/html, so the image breaks) ----
    const webpSrcs = (html.match(/<(?:img|source)\b[^>]*>/gi) || [])
        .flatMap(t => [...t.matchAll(/\b(?:src|srcset)=["']([^"']*)["']/gi)].map(m => m[1]))
        .flatMap(v => v.split(",").map(s => s.trim().split(/\s+/)[0]))
        .filter(u => /\.webp(?:[?#]|$)/i.test(u));
    if (webpSrcs.length) {
        add("warn", "webpImage", webpSrcs.length + " image source(s) use .webp (" + webpSrcs.slice(0, 5).join(", ") + (webpSrcs.length > 5 ? ", …" : "") + "). The PalBuilder server sends .webp files as text/html, so the image breaks for visitors and image search. Fix: use JPG or PNG and compress them.");
    } else if (imgs.length) ok("webpImage", "no .webp image sources");

    // ---- javascript: links (PalBuilder c:a renders as an encrypted javascript: href crawlers cannot follow) ----
    const jsLinks = (html.match(/<a\b[^>]*>/gi) || []).filter(t => /\bhref=["']\s*javascript:/i.test(t));
    if (jsLinks.length) {
        add("warn", "jsLink", jsLinks.length + " <a> link(s) use a javascript: href (usually PalBuilder c:a). Crawlers cannot follow these links, so pages reached only through them become orphans. Fix: use plain <a href=\"page-name.html\"> for menus, footers, breadcrumbs, and every link to another page; keep c:a only for form submits and server actions.");
    } else ok("jsLink", "no javascript: links");

    // ---- thin content ----
    const bodyMatch = html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i);
    const visibleText = (bodyMatch ? bodyMatch[1] : html)
        .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
        .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
        .replace(/<[^>]+>/g, " ")
        .replace(/&[a-z#0-9]+;/gi, " ")
        .replace(/\s+/g, " ")
        .trim();
    const wordCount = visibleText ? visibleText.split(" ").length : 0;
    if (wordCount < 150) {
        add("warn", "thinContent", "The page has only " + wordCount + " words of visible body text — thin for a page that should rank. Search engines may treat it as low-value. Fix: add specific copy answering the page's topic (who it is for, what it does, proof, next step); 150+ words is the floor, not the target.");
    } else ok("thinContent", wordCount + " words of visible text");

    const errors = findings.filter(f => f.severity === "error").length;
    const warnings = findings.filter(f => f.severity === "warn").length;
    return { findings, passed, errors, warnings, url };
}

// ---- robots.txt / sitemap.xml / llms.txt — every WEB pal needs all three (palbuilder-seo skill) ----
// Both reference builds hit the same live bug: on test/stage instances every path falls through
// to the workflow, so without an explicit intercept these files render the homepage HTML instead
// (one pal shipped this as 305 Lighthouse parse errors). That's the #1 thing this check catches.
const CRAWLER_FILES = [
    { name: "robots.txt", kind: "robots", label: "robots.txt", required: true },
    { name: "sitemap.xml", kind: "sitemap", label: "sitemap.xml", required: true },
    { name: "llms.txt", kind: "llms", label: "llms.txt", required: false },
];

function looksLikeFallthroughPage(body) {
    return /<html[\s>]|<!doctype html/i.test(body || "");
}

function auditRobotsTxt(body, contentType) {
    const findings = [];
    if (looksLikeFallthroughPage(body)) {
        findings.push({ severity: "error", rule: "robotsFallthrough", message: "robots.txt returned the homepage HTML, not plain text. On PalBuilder test/stage instances every path falls through to the workflow unless robots.txt is explicitly intercepted. Fix: handle robots.txt before the route switch in run() (see palbuilder-seo skill, Pattern A or B)." });
        return findings;
    }
    if (contentType && !/text\/plain/i.test(contentType)) {
        findings.push({ severity: "warn", rule: "robotsContentType", message: "robots.txt content-type is \"" + contentType + "\" — should be text/plain. Fix: call setContentType(\"text/plain\") on the response." });
    }
    if (!/^User-agent:/im.test(body)) {
        findings.push({ severity: "error", rule: "robotsMissingUserAgent", message: "robots.txt has no \"User-agent:\" line — crawlers may ignore the whole file. Fix: include at minimum \"User-agent: *\" with an Allow:/Disallow: policy." });
    }
    const sm = body.match(/^Sitemap:\s*(\S+)/im);
    if (!sm) {
        findings.push({ severity: "warn", rule: "robotsNoSitemapLine", message: "robots.txt has no \"Sitemap:\" line pointing at sitemap.xml. Fix: add \"Sitemap: https://YOUR-DOMAIN/sitemap.xml\" (absolute URL)." });
    } else if (!ABSOLUTE.test(sm[1])) {
        findings.push({ severity: "error", rule: "robotsSitemapRelative", message: "robots.txt's Sitemap: line is not an absolute URL (\"" + sm[1] + "\"). Fix: use the full https:// URL." });
    }
    return findings;
}

const SITEMAP_MAX_URLS = 50000;
const SITEMAP_MAX_BYTES = 50 * 1024 * 1024;
// W3C Datetime as Google reads it: year, month, or date alone; a time needs a timezone.
const W3C_DATETIME = /^\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01])(T([01]\d|2[0-3]):[0-5]\d(:[0-5]\d(\.\d+)?)?(Z|[+-]([01]\d|2[0-3]):[0-5]\d))?)?)?$/;

const decodeXml = s => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&apos;/g, "'").replace(/&amp;/g, "&");
const sample = list => list.slice(0, 5).join(", ") + (list.length > 5 ? ", and " + (list.length - 5) + " more" : "");

// Entries of a <urlset> or <sitemapindex>: [{ loc, lastmod }], lastmod null when the tag is absent.
function parseSitemap(body) {
    const xml = String(body || "").replace(/<!--[\s\S]*?-->/g, "");
    const isIndex = /<sitemapindex[\s>]/i.test(xml);
    const re = isIndex ? /<sitemap(?:\s[^>]*)?>([\s\S]*?)<\/sitemap>/gi : /<url(?:\s[^>]*)?>([\s\S]*?)<\/url>/gi;
    const entries = [];
    let m;
    while ((m = re.exec(xml))) {
        const loc = m[1].match(/<loc>([\s\S]*?)<\/loc>/i);
        const lastmod = m[1].match(/<lastmod>([\s\S]*?)<\/lastmod>|<lastmod\s*\/>/i);
        if (loc) entries.push({ loc: decodeXml(loc[1].trim()), lastmod: lastmod ? (lastmod[1] || "").trim() : null });
    }
    return { isIndex, entries, rawAmpersand: /&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-f]+);)/i.test(xml.replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, "")) };
}

function parseUrl(value) {
    if (!ABSOLUTE.test(value || "")) return null;
    try { return new URL(value); } catch (e) { return null; }
}

function auditSitemapEntries(body, now) {
    const findings = [];
    const add = (severity, rule, message) => findings.push({ severity, rule, message });
    const { isIndex, entries, rawAmpersand } = parseSitemap(body);
    if (rawAmpersand) add("error", "sitemapUnescaped", "sitemap.xml has an unescaped \"&\", so the XML does not parse and search engines can reject the whole file. Fix: write \"&amp;\" in every URL.");
    if (entries.length > SITEMAP_MAX_URLS || Buffer.byteLength(String(body)) > SITEMAP_MAX_BYTES) {
        add("error", "sitemapTooLarge", "sitemap.xml is over the limit of 50,000 URLs or 50 MB. Fix: split it into more files and serve a <sitemapindex>.");
    }
    const bad = entries.filter(e => !parseUrl(e.loc)).map(e => e.loc || "(empty)");
    if (bad.length) add("error", "sitemapLocRelative", "sitemap.xml has <loc> values that are not absolute URLs: " + sample(bad) + ". Fix: use the full https:// URL of each page.");
    const urls = entries.map(e => parseUrl(e.loc)).filter(Boolean);
    const hosts = [...new Set(urls.map(u => u.origin))];
    if (hosts.length > 1) add("warn", "sitemapMixedHosts", "sitemap.xml lists URLs from more than one origin: " + sample(hosts) + ". Fix: use only the site's canonical scheme and host.");
    const seen = new Set(), dupes = new Set();
    for (const u of urls) { if (seen.has(u.href)) dupes.add(u.href); seen.add(u.href); }
    if (dupes.size) add("warn", "sitemapDuplicate", "sitemap.xml lists the same URL more than once: " + sample([...dupes]) + ". Fix: keep one entry for each page.");

    const dated = entries.filter(e => e.lastmod !== null);
    const invalid = dated.filter(e => !W3C_DATETIME.test(e.lastmod) || Number.isNaN(Date.parse(e.lastmod)));
    if (invalid.length) add("warn", "sitemapLastmodInvalid", "sitemap.xml has <lastmod> values that search engines cannot read: " + sample(invalid.map(e => e.loc + " (\"" + e.lastmod + "\")")) + ". Fix: use YYYY-MM-DD (a time also needs a timezone), or leave the tag out.");
    // One day of tolerance: a date-only value can be ahead of UTC in an eastern timezone.
    const future = dated.filter(e => !invalid.includes(e) && Date.parse(e.lastmod) > now + 86400000);
    if (future.length) add("warn", "sitemapLastmodFuture", "sitemap.xml has <lastmod> dates in the future: " + sample(future.map(e => e.loc + " (" + e.lastmod + ")")) + ". Fix: use the date of the last significant change to the page.");
    if (!isIndex && dated.length > 2 && dated.length === entries.length && !invalid.length && new Set(dated.map(e => e.lastmod)).size === 1) {
        add("warn", "sitemapLastmodIdentical", "Every URL in sitemap.xml has the same <lastmod> (" + dated[0].lastmod + "). Search engines ignore dates that are not accurate. Fix: give each page the date of its own last significant change, or leave the tag out. Ignore this only if all pages really changed on that date.");
    }
    return findings;
}

function auditSitemapXml(body, contentType, { now = Date.now() } = {}) {
    const findings = [];
    if (looksLikeFallthroughPage(body)) {
        findings.push({ severity: "error", rule: "sitemapFallthrough", message: "sitemap.xml returned the homepage HTML, not XML. Fix: handle sitemap.xml explicitly before the route switch in run() (see palbuilder-seo skill, Pattern A or B)." });
        return findings;
    }
    if (contentType && !/xml/i.test(contentType)) {
        findings.push({ severity: "error", rule: "sitemapContentType", message: "sitemap.xml content-type is \"" + contentType + "\" — without application/xml (or text/xml) browsers/crawlers can render the <url>/<loc> tags as plain text instead of a sitemap. Fix: call setContentType(\"application/xml\")." });
    }
    if (!/<(urlset|sitemapindex)[\s>]/i.test(body)) {
        findings.push({ severity: "error", rule: "sitemapMissingUrlset", message: "sitemap.xml has no <urlset> root element — it isn't a valid sitemap. Fix: follow the sitemaps.org schema (see the palbuilder-seo skill)." });
    }
    if (!/<loc>/i.test(body)) {
        findings.push({ severity: "error", rule: "sitemapEmpty", message: "sitemap.xml has no <url><loc> entries — it's empty. Fix: list every public page's absolute URL." });
    }
    return findings.concat(auditSitemapEntries(body, now));
}

// True when the robots.txt group that Googlebot obeys blocks this path (longest rule wins, Allow wins a tie).
function robotsBlocks(groups, pathname) {
    let own = groups.filter(g => g.agents.includes("googlebot"));
    if (!own.length) own = groups.filter(g => g.agents.includes("*"));
    let best = null;
    for (const r of own.flatMap(g => g.rules)) {
        if (!r.path) continue;
        const anchored = r.path.endsWith("$");
        const source = (anchored ? r.path.slice(0, -1) : r.path).split("*").map(p => p.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*");
        if (!new RegExp("^" + source + (anchored ? "$" : "")).test(pathname)) continue;
        if (!best || r.path.length > best.path.length || (r.path.length === best.path.length && r.type === "allow")) best = r;
    }
    return !!best && best.type === "disallow";
}

const bareHost = u => u.hostname.replace(/^www\./i, "").toLowerCase();

// Compare the sitemap with the rendered pages: [{ page, canonical, noindex }]. The audit runs on a
// test instance, so the sitemap's own origin is the site origin, and a canonical on another
// domain (a test host) is not compared.
function crossCheckSitemap(sitemapBody, robotsBody, pages) {
    const { isIndex, entries } = parseSitemap(sitemapBody);
    const urls = entries.map(e => parseUrl(e.loc)).filter(Boolean);
    if (isIndex || !urls.length) return [];
    const findings = [];
    const add = (rule, message) => findings.push({ severity: "warn", rule, message });
    const listed = new Set(urls.map(u => u.href));
    const origin = urls[0].origin;
    const noindex = [], notCanonical = [], missing = [], hidden = [];
    // Lazy: seoLocal requires this module at load time.
    const groups = robotsBody ? require("./seoLocal").parseRobots(robotsBody) : [];

    for (const p of pages) {
        const name = p.page.replace(/^\/+/, "");
        const own = new URL("/" + name, origin);
        const canonical = parseUrl(p.canonical);
        const known = canonical && bareHost(canonical) === bareHost(urls[0]) ? canonical : null;
        const isHome = /^index\.html?$/i.test(name);
        const target = known || (isHome && !listed.has(own.href) ? new URL("/", origin) : own);
        if (p.noindex) {
            if (listed.has(target.href) || listed.has(own.href)) noindex.push(p.page);
            if (robotsBlocks(groups, own.pathname)) hidden.push(p.page);
            continue;
        }
        if (known && listed.has(own.href) && own.href !== known.href) notCanonical.push(own.href + " (canonical " + known.href + ")");
        else if (!listed.has(target.href)) missing.push(p.page + (known ? " (canonical " + known.href + ")" : ""));
    }
    const blocked = urls.filter(u => robotsBlocks(groups, u.pathname + u.search)).map(u => u.href);

    if (noindex.length) add("sitemapNoindex", "sitemap.xml lists pages that have noindex: " + sample(noindex) + ". The two signals conflict. Fix: remove these URLs from the sitemap, or remove noindex if the pages must rank.");
    if (notCanonical.length) add("sitemapNotCanonical", "sitemap.xml lists URLs that are not the page's canonical URL: " + sample(notCanonical) + ". Fix: list exactly the canonical URL.");
    if (missing.length) add("sitemapMissingPage", "Indexable pages are not in sitemap.xml: " + sample(missing) + ". Fix: add the canonical URL of each public page; give a page that must not rank a noindex tag.");
    if (blocked.length) add("sitemapRobotsBlocked", "sitemap.xml lists URLs that robots.txt blocks for Googlebot: " + sample(blocked) + ". Fix: remove the Disallow rule, or remove the URLs from the sitemap.");
    if (hidden.length) add("robotsHidesNoindex", "robots.txt blocks pages that have noindex: " + sample(hidden) + ". A crawler that cannot fetch the page cannot see noindex, so the URL can stay in search results. Fix: remove the Disallow rule for these pages.");
    return findings;
}

function addCrossCheck(crawlerFiles, bodies, pages) {
    const sm = crawlerFiles.sitemap;
    if (!sm || sm.status !== 200 || looksLikeFallthroughPage(bodies.sitemap)) return;
    const robots = crawlerFiles.robots.status === 200 && !looksLikeFallthroughPage(bodies.robots) ? bodies.robots : "";
    const extra = crossCheckSitemap(bodies.sitemap, robots, pages);
    sm.findings.push(...extra);
    sm.warnings += extra.length;
}

function auditCrawlerFile(kind, label, r, required) {
    if (r.status !== 200) {
        return [{ severity: required ? "error" : "warn", rule: kind + "Missing",
            message: "/" + label + " returned HTTP " + r.status + (required
                ? " — every WEB pal needs this file. Fix: see the palbuilder-seo skill's robots.txt/sitemap.xml section."
                : " — optional, but recommended for AI-crawler/LLM discovery. See the palbuilder-seo skill.") }];
    }
    if (kind === "robots") return auditRobotsTxt(r.html, r.contentType);
    if (kind === "sitemap") return auditSitemapXml(r.html, r.contentType);
    return []; // llms.txt: presence is the only check
}

// Fetch and audit robots.txt/sitemap.xml/llms.txt against an already-opened instance session.
// Pass `bodies` to also receive each raw body by kind (kept out of the result, which is printed as JSON).
async function auditCrawlerFiles(inst, bodies = {}) {
    const out = {};
    for (const f of CRAWLER_FILES) {
        const r = await inst.fetchPath(f.name);
        const findings = auditCrawlerFile(f.kind, f.label, r, f.required);
        bodies[f.kind] = r.html;
        out[f.kind] = { label: f.label, status: r.status, findings,
            errors: findings.filter(x => x.severity === "error").length,
            warnings: findings.filter(x => x.severity === "warn").length };
    }
    return out;
}

function crawlerTotals(crawlerFiles) {
    let errors = 0, warnings = 0;
    for (const k of Object.keys(crawlerFiles || {})) { errors += crawlerFiles[k].errors; warnings += crawlerFiles[k].warnings; }
    return { errors, warnings };
}

// Format for an agent: verdict first, then every finding spelled out, then what passed
// (positive confirmation so a literal-minded agent knows those areas are done).
function crawlerFileLines(crawlerFiles) {
    if (!crawlerFiles) return [];
    const lines = ["Crawler files:"];
    for (const k of Object.keys(crawlerFiles)) {
        const c = crawlerFiles[k];
        if (!c.findings.length) { lines.push("   " + c.label + ": OK"); continue; }
        for (const f of c.findings) lines.push("   " + c.label + ": " + (f.severity === "error" ? "ERROR" : "WARNING") + " — " + f.message);
    }
    return lines;
}

function formatSeoAudit(result) {
    // Sitewide shape: result.pages = per-page audits
    if (result.pages && Array.isArray(result.pages)) {
        const head = (result.errors > 0 ? "SEO AUDIT FAILED" : result.warnings > 0 ? "SEO AUDIT PASSED WITH WARNINGS" : "SEO AUDIT PASSED")
            + " — " + result.errors + " error(s), " + result.warnings + " warning(s) across " + result.pageCount + " page(s).";
        const lines = [head];
        if (result.errors > 0) lines.push("ERROR = materially hurts how search engines/social scrapers handle the page; fix every error.");
        lines.push(...crawlerFileLines(result.crawlerFiles));
        lines.push(...lighthouseSummaryLine(result.lighthouseSummary));
        for (const p of result.pages) {
            if (p.fetchFailed) { lines.push(p.page + ": ERROR — page did not render (HTTP " + p.status + "). Check the route in the workflow and the pal.json entry."); continue; }
            if (!p.findings.length && !p.lighthouse) continue;
            // noindex suppresses SEO warnings only; advisory Lighthouse warnings still show.
            const noindex = p.noindex ? (p.lighthouse ? " (noindex — SEO warnings suppressed; Lighthouse still shown)" : " (noindex — warnings suppressed)") : "";
            lines.push(p.page + noindex + ":");
            appendGroupedFindings(lines, p.findings);
            lines.push(...lighthouseLines(p.lighthouse, "   "));
        }
        // Fully clean = no SEO findings AND no failed Lighthouse audits.
        const clean = result.pages.filter(p => !p.fetchFailed && !p.findings.length
            && !(p.lighthouse && Array.isArray(p.lighthouse.failed) && p.lighthouse.failed.length)).length;
        lines.push(clean + "/" + result.pageCount + " pages fully clean.");
        return lines.join("\n");
    }
    const { findings, passed, errors, warnings, url } = result;
    const head = (errors > 0 ? "SEO AUDIT FAILED" : warnings > 0 ? "SEO AUDIT PASSED WITH WARNINGS" : "SEO AUDIT PASSED")
        + " — " + errors + " error(s), " + warnings + " warning(s)" + (url ? " for " + url : "") + ".";
    const lines = [head];
    if (errors > 0) lines.push("ERROR = materially hurts how search engines/social scrapers handle this page; fix every error.");
    lines.push(...crawlerFileLines(result.crawlerFiles));
    appendGroupedFindings(lines, findings);
    if (result.lighthouse) lines.push(...lighthouseLines(result.lighthouse, ""));
    else lines.push(...lighthouseSummaryLine(result.lighthouseSummary));
    if (passed.length) lines.push("Passed: " + passed.map(p => p.message).join(" · "));
    return lines.join("\n");
}

function appendGroupedFindings(lines, findings) {
    const byRule = new Map();
    for (const finding of findings || []) {
        const rule = finding.rule || "unknown-rule";
        if (!byRule.has(rule)) byRule.set(rule, []);
        byRule.get(rule).push(finding);
    }
    let grouped = 0;
    for (const [rule, values] of byRule) {
        const severity = values.some(value => value.severity === "error") ? "ERROR" : "WARNING";
        const messages = Array.from(new Set(values.map(value => value.message)));
        grouped += values.length - messages.length;
        lines.push("   " + severity + " " + rule + " (" + values.length + ") — " + messages.join(" · "));
    }
    if (grouped) lines.push("   " + grouped + " duplicate finding(s) grouped.");
}

// Lighthouse lines for one page: scores, then the worst failed audits (bounded).
const LH_MAX_FAILED = 8;
function lighthouseLines(lh, indent) {
    if (!lh) return [];
    if (lh.skipped) return [indent + "Lighthouse (advisory): skipped — " + lh.reason];
    const scores = Object.entries(lh.scores || {}).map(([k, v]) => k + " " + (v === null ? "n/a" : v)).join(" · ");
    const lines = [indent + "Lighthouse (advisory): " + scores + (lh.report && lh.report.html ? " — report " + lh.report.html : "")];
    for (const a of (lh.failed || []).slice(0, LH_MAX_FAILED)) {
        const sav = a.savings ? " [save " + Object.entries(a.savings).map(([k, v]) => k + " " + v).join(", ") + "]" : "";
        const at = (a.items || []).map(i => i.selector || i.url || i.snippet).filter(Boolean).slice(0, 3);
        lines.push(indent + "   WARNING lighthouse:" + a.id + " — " + a.title + (a.displayValue ? " (" + a.displayValue + ")" : "") + sav
            + (at.length ? " at " + at.join(", ") : ""));
    }
    const more = (lh.failed || []).length - LH_MAX_FAILED;
    if (more > 0) lines.push(indent + "   " + more + " more failed audit(s) in the full report.");
    return lines;
}

function lighthouseSummaryLine(summary) {
    if (!summary) return [];
    if (summary.disabled || (!summary.ran && summary.reason)) return ["Lighthouse (advisory): skipped — " + summary.reason];
    const lowest = Object.entries(summary.lowest || {}).map(([k, v]) => k + " " + v).join(" · ");
    return ["Lighthouse (advisory, never blocks) lowest per category: " + (lowest || "none")
        + (summary.skipped ? " (" + summary.skipped + " page(s) skipped)" : "")];
}

// Fetch the rendered page via the preview plumbing and audit it. Web pals only.
// options.lighthouse === false skips the Lighthouse step; options.deps lets tests stub
// runPreview / openInstanceSession / the Lighthouse runner.
async function runSeoAudit(session, guid, record, workspaceDir, options = {}) {
    const deps = options.deps || {};
    const preview = deps.runPreview || runPreview;
    const openInst = deps.openInstanceSession || openInstanceSession;
    const doLighthouse = options.lighthouse !== false;
    const lh = (url, inst, name) => runLighthouse(url, { cookieHeader: inst && inst.cookieHeader ? inst.cookieHeader() : "",
        workspaceDir, name, runner: deps.lighthouseRunner, timeoutMs: deps.lighthouseTimeoutMs });
    const disabledSummary = { disabled: true, ran: 0, skipped: 0, lowest: {}, reason: "disabled (--no-lighthouse / lighthouse:false)" };

    // Page list from the workspace manifest — audit EVERY page, not just the landing page
    // (the OBE smoke test had to rebuild this by hand: 9 of 23 pages had findings index.html didn't).
    let pageNames = [];
    try {
        const pj = JSON.parse(fs.readFileSync(path.join(workspaceDir, "pal.json"), "utf8"));
        pageNames = (((pj.pages || {}).entry) || []).map(e => e.string).filter(Boolean);
    } catch (e) { /* fall through to landing-page-only */ }

    if (!pageNames.length) {
        const p = await preview(session, guid, record, workspaceDir, { workflow: "web" });
        if (!p.previewed) return { audited: false, reason: p.reason, validation: p.validation };
        if (!p.agentVisible) {
            return { audited: false, reason: "SEO audit works on WEB pals (their render is publicly fetchable). This is a " + p.kind + " pal — console pages aren't crawled by search engines, so an SEO audit doesn't apply." };
        }
        const result = auditHtml(p.html, { url: p.url });
        const inst = await openInst(session, guid);
        const crawlerFiles = inst.opened ? await auditCrawlerFiles(inst) : null;
        const ct = crawlerTotals(crawlerFiles);
        let lighthouse, lighthouseSummary = disabledSummary;
        if (doLighthouse) {
            lighthouse = inst.opened && p.status === 200
                ? await lh(p.finalUrl || p.url, inst, "index")
                : { skipped: true, reason: inst.opened ? "landing page HTTP " + p.status : "test instance did not open" };
            lighthouseSummary = summarizeLighthouse([lighthouse]);
            if (lighthouse.skipped) lighthouseSummary.reason = lighthouse.reason;
        }
        // Advisory only: Lighthouse never adds to errors or warnings.
        return Object.assign({ audited: true, dirty: p.dirty, dirtyFiles: p.dirtyFiles, pages: null, crawlerFiles }, result,
            { errors: result.errors + ct.errors, warnings: result.warnings + ct.warnings, lighthouse, lighthouseSummary });
    }

    const inst = await openInst(session, guid);
    if (!inst.opened) return { audited: false, reason: inst.reason, validation: inst.validation };
    const bodies = {};
    const crawlerFiles = await auditCrawlerFiles(inst, bodies);
    const pages = [];
    const rendered = [];
    let errors = 0, warnings = 0;
    for (const name of pageNames) {
        const r = await inst.fetchPath(name);
        if (r.status !== 200) {
            pages.push({ page: name, fetchFailed: true, status: r.status, findings: [], errors: 1, warnings: 0 });
            errors += 1;
            continue;
        }
        const noindex = /<meta[^>]*name=["']robots["'][^>]*noindex/i.test(r.html);
        const a = auditHtml(r.html, { url: r.url });
        // Only real HTML pages belong in the sitemap (a pal.json entry can also be robots.txt).
        if (looksLikeFallthroughPage(r.html)) rendered.push({ page: name, noindex, canonical: canonicalHrefOf(r.html) });
        if (noindex) {
            // noindex pages aren't crawled — og/canonical/JSON-LD gaps don't matter; keep only errors
            a.findings = a.findings.filter(f => f.severity === "error");
            a.warnings = 0;
            a.errors = a.findings.length;
        }
        const page = Object.assign({ page: name, noindex }, a);
        // Advisory only: Lighthouse never adds to errors or warnings.
        if (doLighthouse) page.lighthouse = await lh(r.url, inst, name);
        pages.push(page);
        errors += a.errors; warnings += a.warnings;
    }
    addCrossCheck(crawlerFiles, bodies, rendered);
    const ct = crawlerTotals(crawlerFiles);
    const lighthouseSummary = doLighthouse ? summarizeLighthouse(pages.map(p => p.lighthouse)) : disabledSummary;
    return { audited: true, pages, errors: errors + ct.errors, warnings: warnings + ct.warnings, pageCount: pageNames.length, crawlerFiles, lighthouseSummary };
}
module.exports = { auditHtml, formatSeoAudit, lighthouseLines, lighthouseSummaryLine, runSeoAudit, collectMetas, auditRobotsTxt, auditSitemapXml, crossCheckSitemap, auditCrawlerFile, auditCrawlerFiles };
