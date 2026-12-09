"use strict";
// src/core/seoReach.js: the network checks run against a fake fetcher, fake TLS reader, and fake
// clock, so no test touches the network or waits. clickDepth runs on a temp workspace.
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const { tmpWorkspace } = require("./helpers");
const { botAccess, redirectVariants, certExpiry, clickDepth, createClient } = require("../src/core/seoReach");

function fakeClock() {
    let t = Date.parse("2026-12-09T00:00:00Z");
    return { now: () => t, sleep: async ms => { t += ms; }, slept: () => t - Date.parse("2026-12-09T00:00:00Z") };
}

function response(status, { location, body = "" } = {}) {
    return { status, headers: { get: n => (n.toLowerCase() === "location" ? location || null : null) }, text: async () => body };
}

// routes: URL -> response, or (init) -> response. Records every call.
function fakeFetcher(routes) {
    const calls = [];
    const fetcher = async (url, init) => {
        calls.push({ url, init });
        const r = routes[url];
        if (!r) throw new Error("fetch failed: " + url);
        return typeof r === "function" ? r(init) : r;
    };
    return { fetcher, calls };
}

test("botAccess flags a 403 for one bot and says a UA test does not prove a firewall rule", async () => {
    const clock = fakeClock();
    const { fetcher, calls } = fakeFetcher({
        "https://example.com/robots.txt": response(200, { body: "User-agent: *\nAllow: /\n" }),
        "https://example.com/": init => response(/GPTBot/.test(init.headers["user-agent"]) ? 403 : 200)
    });
    const r = await botAccess("https://example.com", ["/"], { fetcher, now: clock.now, sleep: clock.sleep });
    const gpt = r.bots.find(b => b.bot === "GPTBot");
    assert.strictEqual(gpt.status, 403);
    assert.strictEqual(gpt.blocked, true);
    assert.strictEqual(r.bots.find(b => b.bot === "Googlebot").blocked, false);
    const ext = r.bots.find(b => b.bot === "Google-Extended");
    assert.strictEqual(ext.status, null, "Google-Extended is a robots.txt token only");
    assert.ok(r.findings.some(f => f.rule === "botBlocked" && /GPTBot/.test(f.message)));
    assert.match(r.note, /does not prove a firewall rule/);
    // 1 robots.txt + 7 bots with a real user agent; no cookies, no credentials.
    assert.strictEqual(calls.length, 8);
    for (const c of calls) {
        assert.strictEqual(c.init.credentials, "omit");
        assert.ok(!("cookie" in c.init.headers));
    }
    assert.ok(clock.slept() >= 7000, "at most 1 request per second per host");
});

test("redirectVariants fails a two-hop chain", async () => {
    const clock = fakeClock();
    const { fetcher } = fakeFetcher({
        "http://example.com/": response(301, { location: "http://www.example.com/" }),
        "http://www.example.com/": response(301, { location: "https://www.example.com/" }),
        "https://example.com/": response(301, { location: "https://www.example.com/" }),
        "https://www.example.com/": response(200)
    });
    const r = await redirectVariants("https://www.example.com", { fetcher, now: clock.now, sleep: clock.sleep });
    assert.strictEqual(r.pass, false);
    assert.ok(r.findings.some(f => f.rule === "redirectChain" && f.file === "http://example.com/"));
});

test("redirectVariants passes a clean single 301 hop to one final URL", async () => {
    const clock = fakeClock();
    const { fetcher } = fakeFetcher({
        "http://example.com/": response(301, { location: "https://www.example.com/" }),
        "http://www.example.com/": response(308, { location: "https://www.example.com/" }),
        "https://example.com/": response(301, { location: "https://www.example.com/" }),
        "https://www.example.com/": response(200)
    });
    const r = await redirectVariants("https://www.example.com", { fetcher, now: clock.now, sleep: clock.sleep });
    assert.strictEqual(r.pass, true, JSON.stringify(r.findings));
    assert.deepStrictEqual(r.finalUrls, ["https://www.example.com/"]);
});

test("redirectVariants never follows a hop to another host", async () => {
    const clock = fakeClock();
    const { fetcher, calls } = fakeFetcher({
        "http://example.com/": response(301, { location: "https://evil.test/" }),
        "http://www.example.com/": response(301, { location: "https://example.com/" }),
        "https://example.com/": response(200),
        "https://www.example.com/": response(301, { location: "https://example.com/" })
    });
    const r = await redirectVariants("https://example.com", { fetcher, now: clock.now, sleep: clock.sleep });
    assert.strictEqual(r.pass, false);
    assert.ok(!calls.some(c => c.url.includes("evil.test")));
});

test("the client refuses other hosts and stops at the request budget", async () => {
    const clock = fakeClock();
    const { fetcher } = fakeFetcher({ "https://example.com/": response(200) });
    const client = createClient("https://example.com", { fetcher, now: clock.now, sleep: clock.sleep, maxRequests: 2 });
    await assert.rejects(client.request("https://other.test/"), /outside the --origin host/);
    await client.request("https://example.com/");
    await client.request("https://example.com/");
    await assert.rejects(client.request("https://example.com/"), /budget/);
});

test("certExpiry is an error at 5 days and a warning under 30 days", async () => {
    const clock = fakeClock();
    const in5 = new Date(clock.now() + 5 * 86400000 + 3600000).toUTCString();
    const r = await certExpiry("https://example.com", { tlsReader: async () => ({ valid_to: in5 }), now: clock.now });
    assert.strictEqual(r.daysLeft, 5);
    assert.strictEqual(r.errors, 1);
    const in20 = new Date(clock.now() + 20 * 86400000 + 3600000).toUTCString();
    const w = await certExpiry("https://example.com", { tlsReader: async () => ({ valid_to: in20 }), now: clock.now });
    assert.strictEqual(w.errors, 0);
    assert.strictEqual(w.warnings, 1);
});

function page(links) {
    return "<!doctype html><html><head><title>t</title></head><body>" +
        links.map(h => "<a href='" + h + "'>x</a>").join("") + "</body></html>";
}

test("clickDepth reports an orphan page and a depth-4 page", () => {
    const dir = tmpWorkspace({
        "pages/index.html": page(["/a", "${dynamicUrl}"]),
        "pages/a.html": page(["/b"]),
        "pages/b.html": page(["c.html"]),
        "pages/c.html": page(["/d"]),
        "pages/d.html": page(["/"]),
        "pages/lonely.html": page(["/"])
    });
    try {
        const r = clickDepth(dir);
        const byRoute = Object.fromEntries(r.rows.map(x => [x.route, x]));
        assert.strictEqual(byRoute["/d"].depth, 4);
        assert.deepStrictEqual(r.deep, ["/d"]);
        assert.deepStrictEqual(r.orphans, ["/lonely"]);
        assert.strictEqual(r.dynamicLinks, 1);
        assert.match(r.note, /not seen/);
        assert.strictEqual(r.errors, 0);
        assert.ok(r.findings.some(f => f.rule === "orphanPage" && f.file === "pages/lonely.html"));
        assert.ok(r.findings.some(f => f.rule === "deepPage" && f.file === "pages/d.html"));
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
