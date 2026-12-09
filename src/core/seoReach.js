"use strict";
// Playbook checks that one HTTP client can do (spec 45): per-bot access (G1.3), redirect variants
// (G1.4), certificate expiry (G1.14), and click depth / orphans from local pages (G3.5-G3.7).
//
// Safety: every network call goes through one client that allows only the --origin host and its
// bare/www pair, sends no cookies or credentials, waits at least 1 s between requests to a host,
// and stops after 60 requests in a run. fetcher, tlsReader, sleep, and now are injectable, so the
// tests use no network and no real clock.
const path = require("path");
const tls = require("tls");
const { scanSite, assemble, routeFor, attr, isDynamic, parseRobots } = require("./seoLocal");

const MAX_REQUESTS = 60;
const MIN_INTERVAL_MS = 1000;
const MAX_HOPS = 5;
const BLOCK_STATUSES = new Set([401, 403, 429, 503]);
const MAX_DEPTH = 3;

// Google-Extended is a robots.txt token only: Google sends no request with that user agent.
const BOTS = [
    { bot: "Googlebot", ua: "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)" },
    { bot: "Bingbot", ua: "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)" },
    { bot: "OAI-SearchBot", ua: "Mozilla/5.0 (compatible; OAI-SearchBot/1.0; +https://openai.com/searchbot)" },
    { bot: "ChatGPT-User", ua: "Mozilla/5.0 (compatible; ChatGPT-User/1.0; +https://openai.com/bot)" },
    { bot: "GPTBot", ua: "Mozilla/5.0 (compatible; GPTBot/1.1; +https://openai.com/gptbot)" },
    { bot: "PerplexityBot", ua: "Mozilla/5.0 (compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)" },
    { bot: "ClaudeBot", ua: "Mozilla/5.0 (compatible; ClaudeBot/1.0; +claudebot@anthropic.com)" },
    { bot: "Google-Extended", ua: null }
];
const CLIENT_UA = "pal-growth-seo-reach/1";

function finding(list, severity, rule, file, message) {
    list.push({ severity, rule, file, message });
}

function tally(findings) {
    return {
        errors: findings.filter(f => f.severity === "error").length,
        warnings: findings.filter(f => f.severity === "warn").length
    };
}

function normalizeOrigin(origin) {
    const raw = /^https?:\/\//i.test(String(origin)) ? String(origin) : "https://" + origin;
    const u = new URL(raw);
    return { url: u, host: u.hostname.toLowerCase(), bare: u.hostname.toLowerCase().replace(/^www\./, "") };
}

// One client per run: host allow-list, request budget, and a per-host 1 request/second limit.
function createClient(origin, opts = {}) {
    const fetcher = opts.fetcher || ((url, init) => fetch(url, init));
    const sleep = opts.sleep || (ms => new Promise(r => setTimeout(r, ms)));
    const now = opts.now || (() => Date.now());
    const maxRequests = opts.maxRequests || MAX_REQUESTS;
    const { bare } = normalizeOrigin(origin);
    const allowed = new Set([bare, "www." + bare]);
    const last = new Map();
    let count = 0;
    async function request(url, { userAgent = CLIENT_UA } = {}) {
        const host = new URL(url).hostname.toLowerCase();
        if (!allowed.has(host)) throw new Error("host " + host + " is outside the --origin host; not requested");
        if (count >= maxRequests) throw new Error("request budget of " + maxRequests + " per run is used up");
        const prev = last.get(host);
        if (prev !== undefined) {
            const wait = prev + MIN_INTERVAL_MS - now();
            if (wait > 0) await sleep(wait);
        }
        count++;
        last.set(host, now());
        // redirect: "manual" so hops are counted by hand; credentials: "omit" and no Cookie header.
        return fetcher(url, { method: "GET", redirect: "manual", credentials: "omit", headers: { "user-agent": userAgent } });
    }
    return { request, allowed, get count() { return count; } };
}

// ---------------------------------------------------------------- robots path rules

function ruleMatches(rulePath, target) {
    const anchored = rulePath.endsWith("$");
    const body = anchored ? rulePath.slice(0, -1) : rulePath;
    const re = new RegExp("^" + body.split("*").map(s => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*") + (anchored ? "$" : ""));
    return re.test(target);
}

// RFC 9309: the most specific group (else "*"), then the longest matching rule; Allow wins a tie.
function robotsVerdict(groups, bot, target) {
    const token = bot.toLowerCase();
    let group = groups.filter(g => g.agents.includes(token));
    if (!group.length) group = groups.filter(g => g.agents.includes("*"));
    let best = null;
    for (const r of group.flatMap(g => g.rules)) {
        if (r.path === "" || !ruleMatches(r.path, target)) continue;
        const len = r.path.replace(/\$$/, "").length;
        if (!best || len > best.len || (len === best.len && r.type === "allow")) best = { len, type: r.type };
    }
    return best && best.type === "disallow" ? "disallowed" : "allowed";
}

// ---------------------------------------------------------------- botAccess (G1.3)

async function botAccess(origin, paths = ["/"], opts = {}) {
    const client = opts.client || createClient(origin, opts);
    const { url } = normalizeOrigin(origin);
    const base = url.protocol + "//" + url.host;
    const findings = [];
    let groups = [];
    let robotsStatus = null;
    try {
        const res = await client.request(base + "/robots.txt");
        robotsStatus = res.status;
        if (res.status === 200) groups = parseRobots(await res.text());
        else finding(findings, "warn", "robotsMissing", "/robots.txt", "robots.txt returned HTTP " + res.status + "; every bot is treated as allowed.");
    } catch (e) {
        finding(findings, "warn", "robotsUnreachable", "/robots.txt", "robots.txt was not fetched: " + e.message);
    }
    const results = [];
    for (const { bot, ua } of BOTS) {
        for (const p of paths) {
            const row = { bot, path: p, robots: robotsVerdict(groups, bot, p), status: null, blocked: false };
            if (!ua) { row.note = "robots.txt token only; no request sent"; results.push(row); continue; }
            try {
                const res = await client.request(base + p, { userAgent: ua });
                row.status = res.status;
                row.blocked = BLOCK_STATUSES.has(res.status);
            } catch (e) { row.error = e.message; }
            if (row.blocked) finding(findings, "error", "botBlocked", p, bot + " got HTTP " + row.status + " (a firewall, CDN, or bot rule may block it).");
            if (row.robots === "disallowed" && ["Googlebot", "Bingbot", "OAI-SearchBot"].includes(bot)) {
                finding(findings, "error", "robotsBlocksSearch", p, "robots.txt disallows " + bot + " on " + p + ".");
            }
            if (row.error) finding(findings, "warn", "botRequestFailed", p, bot + ": " + row.error);
            results.push(row);
        }
    }
    return Object.assign({
        check: "botAccess", origin: base, robotsStatus, bots: results,
        note: "A user-agent test does not prove a firewall rule: a firewall can verify real bot IPs, so a pass here can still be a block for the real bot.",
        findings
    }, tally(findings));
}

// ---------------------------------------------------------------- redirectVariants (G1.4)

async function followChain(client, start) {
    const hops = [];
    let current = start;
    for (let i = 0; i <= MAX_HOPS; i++) {
        let res;
        try { res = await client.request(current); } catch (e) { return { start, hops, final: null, error: e.message }; }
        const location = res.headers && typeof res.headers.get === "function" ? res.headers.get("location") : null;
        if (res.status >= 300 && res.status < 400 && location) {
            const next = new URL(location, current).toString();
            hops.push({ from: current, status: res.status, to: next });
            if (i === MAX_HOPS) return { start, hops, final: null, error: "more than " + MAX_HOPS + " hops" };
            if (!client.allowed.has(new URL(next).hostname.toLowerCase())) {
                return { start, hops, final: null, error: "redirects to another host (" + new URL(next).hostname + "); not followed" };
            }
            current = next;
            continue;
        }
        return { start, hops, final: current, status: res.status };
    }
    return { start, hops, final: null, error: "more than " + MAX_HOPS + " hops" };
}

function toggleSlash(p) {
    return p.endsWith("/") ? p.replace(/\/+$/, "") : p + "/";
}

async function redirectVariants(origin, opts = {}) {
    const client = opts.client || createClient(origin, opts);
    const { url, bare } = normalizeOrigin(origin);
    const p = url.pathname || "/";
    const starts = [];
    for (const scheme of ["http", "https"]) for (const h of [bare, "www." + bare]) starts.push(scheme + "://" + h + p);
    if (p !== "/") starts.push("https://" + url.hostname + toggleSlash(p));
    const chains = [];
    for (const s of starts) chains.push(await followChain(client, s));
    const findings = [];
    const finals = new Set();
    for (const c of chains) {
        if (c.error) {
            const sev = /ENOTFOUND|getaddrinfo|fetch failed/i.test(c.error) ? "warn" : "error";
            finding(findings, sev, "redirectUnresolved", c.start, c.error);
            continue;
        }
        finals.add(c.final);
        if (c.hops.length > 1) finding(findings, "error", "redirectChain", c.start, c.hops.length + " hops (" + c.hops.map(h => h.status).join(" -> ") + "). Use one 301 or 308 hop to " + c.final + ".");
        const bad = c.hops.filter(h => h.status !== 301 && h.status !== 308);
        if (bad.length) finding(findings, "error", "redirectNotPermanent", c.start, "Hop status " + bad.map(h => h.status).join(", ") + " is not permanent. Use 301 or 308.");
        if (c.status !== 200) finding(findings, "error", "redirectFinalStatus", c.start, "The final URL " + c.final + " returned HTTP " + c.status + ".");
    }
    if (finals.size > 1) finding(findings, "error", "redirectSplit", null, "The variants end at " + finals.size + " different URLs: " + Array.from(finals).join(", ") + ".");
    const t = tally(findings);
    return Object.assign({ check: "redirectVariants", host: url.hostname, chains, finalUrls: Array.from(finals), pass: t.errors === 0, findings }, t);
}

// ---------------------------------------------------------------- certExpiry (G1.14)

function defaultTlsReader(host) {
    return new Promise((resolve, reject) => {
        const socket = tls.connect({ host, port: 443, servername: host, timeout: 10000 }, () => {
            const cert = socket.getPeerCertificate();
            socket.end();
            resolve({ valid_to: cert && cert.valid_to });
        });
        socket.on("timeout", () => { socket.destroy(); reject(new Error("TLS timeout")); });
        socket.on("error", reject);
    });
}

async function certExpiry(origin, opts = {}) {
    const tlsReader = opts.tlsReader || defaultTlsReader;
    const now = opts.now || (() => Date.now());
    const { host } = normalizeOrigin(origin);
    const findings = [];
    let validTo = null;
    let days = null;
    try {
        const cert = await tlsReader(host);
        validTo = cert && cert.valid_to;
        const t = Date.parse(validTo);
        if (Number.isNaN(t)) throw new Error("no valid_to date in the certificate");
        days = Math.floor((t - now()) / 86400000);
        if (days < 7) finding(findings, "error", "certExpiry", host, "The certificate expires in " + days + " day(s) (" + validTo + "). Renew it now.");
        else if (days < 30) finding(findings, "warn", "certExpiry", host, "The certificate expires in " + days + " day(s) (" + validTo + "). Check auto-renewal.");
    } catch (e) {
        finding(findings, "error", "certUnreadable", host, "The certificate was not read: " + e.message);
    }
    return Object.assign({ check: "certExpiry", host, validTo, daysLeft: days, findings }, tally(findings));
}

// ---------------------------------------------------------------- reach (CLI / MCP entry)

async function runReach(origin, opts = {}) {
    const client = createClient(origin, opts);
    const paths = opts.paths && opts.paths.length ? opts.paths : ["/"];
    const bots = await botAccess(origin, paths, Object.assign({}, opts, { client }));
    const redirects = await redirectVariants(origin, Object.assign({}, opts, { client }));
    const cert = await certExpiry(origin, opts);
    const findings = [].concat(bots.findings, redirects.findings, cert.findings);
    return Object.assign({ check: "reach", origin: bots.origin, requests: client.count, botAccess: bots, redirectVariants: redirects, certExpiry: cert, findings }, tally(findings));
}

// ---------------------------------------------------------------- clickDepth (G3.5-G3.7)

function routeKey(route) {
    let r = route.split("#")[0].split("?")[0];
    r = r.replace(/\/index\.html?$/i, "/").replace(/\.html?$/i, "");
    if (r.length > 1) r = r.replace(/\/+$/, "");
    return r || "/";
}

function clickDepth(dir, opts = {}) {
    const site = scanSite(dir);
    const docs = site.files.filter(f => f.document);
    const pagesOnly = docs.filter(f => /^pages\//.test(f.rel));
    const pages = pagesOnly.length ? pagesOnly : docs;
    const byKey = new Map();
    for (const f of pages) byKey.set(routeKey(routeFor(f.rel)), f.rel);
    const host = opts.domain ? String(opts.domain).replace(/^https?:\/\//i, "").split("/")[0].toLowerCase() : null;
    const edges = new Map();
    let dynamicLinks = 0;
    for (const f of pages) {
        const html = assemble(f, site).html;
        const from = routeKey(routeFor(f.rel));
        const out = new Set();
        for (const tag of html.match(/<a\b[^>]*>/gi) || []) {
            let href = attr(tag, "href");
            if (!href) continue;
            href = href.trim();
            if (isDynamic(href)) { dynamicLinks++; continue; }
            if (/^https?:\/\//i.test(href)) {
                const u = new URL(href);
                if (!host || u.hostname.toLowerCase().replace(/^www\./, "") !== host.replace(/^www\./, "")) continue;
                href = u.pathname;
            } else if (/^(#|[a-z][a-z0-9+.-]*:|\/\/)/i.test(href)) continue;
            const abs = href.startsWith("/") ? href : path.posix.join(path.posix.dirname(from === "/" ? "/x" : from), href);
            const key = routeKey(path.posix.normalize(abs));
            if (byKey.has(key) && key !== from) out.add(key);
        }
        edges.set(from, out);
    }
    const findings = [];
    const home = byKey.has("/") ? "/" : null;
    const depth = new Map();
    if (!home) {
        finding(findings, "error", "homeMissing", null, "No home page (pages/index.html) found; click depth needs a start page.");
    } else {
        depth.set(home, 0);
        const queue = [home];
        while (queue.length) {
            const cur = queue.shift();
            for (const next of edges.get(cur) || []) if (!depth.has(next)) { depth.set(next, depth.get(cur) + 1); queue.push(next); }
        }
    }
    const inlinks = new Map(Array.from(byKey.keys()).map(k => [k, 0]));
    for (const [, out] of edges) for (const k of out) inlinks.set(k, inlinks.get(k) + 1);
    const rows = Array.from(byKey.entries()).map(([route, file]) => ({
        route, file, depth: depth.has(route) ? depth.get(route) : null, inlinks: inlinks.get(route)
    })).sort((a, b) => (a.depth ?? 99) - (b.depth ?? 99) || (a.route < b.route ? -1 : 1));
    const orphans = rows.filter(r => r.route !== home && r.inlinks === 0);
    const deep = rows.filter(r => r.depth !== null && r.depth > MAX_DEPTH);
    const unreachable = rows.filter(r => r.depth === null && r.route !== home && r.inlinks > 0);
    for (const r of orphans) finding(findings, "warn", "orphanPage", r.file, "No page links to " + r.route + ". Add a link from its hub page.");
    for (const r of deep) finding(findings, "warn", "deepPage", r.file, r.route + " is " + r.depth + " clicks from the home page. Keep it at " + MAX_DEPTH + " or fewer.");
    for (const r of unreachable) finding(findings, "warn", "unreachablePage", r.file, r.route + " has inlinks but no static path from the home page.");
    return Object.assign({
        check: "depth", pages: rows.length, home, maxDepth: rows.reduce((m, r) => r.depth !== null && r.depth > m ? r.depth : m, 0),
        dynamicLinks, rows, orphans: orphans.map(r => r.route), deep: deep.map(r => r.route),
        note: "Only static <a href> links in local pages and their static fragments are seen. Links that workflows build from data (${...}) are not seen.",
        findings
    }, tally(findings));
}

// ---------------------------------------------------------------- format

function formatReach(r) {
    const lines = [];
    if (r.check === "reach") {
        lines.push("seo reach: " + r.origin + " (" + r.requests + " request(s))");
        for (const b of r.botAccess.bots) lines.push("  " + b.bot + " " + b.path + ": robots " + b.robots + (b.status !== null ? ", HTTP " + b.status : "") + (b.blocked ? " BLOCKED" : "") + (b.note ? " (" + b.note + ")" : ""));
        lines.push("  " + r.botAccess.note);
        lines.push("  redirects: " + (r.redirectVariants.pass ? "pass" : "fail") + "; final URL(s): " + (r.redirectVariants.finalUrls.join(", ") || "none"));
        lines.push("  certificate: " + (r.certExpiry.daysLeft !== null ? r.certExpiry.daysLeft + " day(s) left" : "not read"));
    }
    if (r.check === "depth") {
        lines.push("seo depth: " + r.pages + " page(s), max depth " + r.maxDepth + ", " + r.orphans.length + " orphan(s), " + r.deep.length + " page(s) deeper than " + MAX_DEPTH);
        for (const row of r.rows) lines.push("  " + (row.depth === null ? "-" : row.depth) + "  " + row.route + " (" + row.inlinks + " inlink(s))");
        lines.push("  " + r.note);
    }
    for (const f of r.findings || []) lines.push((f.severity === "error" ? "ERROR " : "WARN  ") + f.rule + (f.file ? " [" + f.file + "]" : "") + ": " + f.message);
    lines.push(r.errors + " error(s), " + r.warnings + " warning(s).");
    return lines.join("\n");
}

module.exports = {
    BOTS, MAX_REQUESTS, MAX_DEPTH,
    createClient, robotsVerdict, botAccess, redirectVariants, certExpiry, runReach, clickDepth, formatReach
};
