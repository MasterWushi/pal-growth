"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { submit, run, ENDPOINT, MAX_URLS } = require("../src/core/indexNow");

const KEY = "0123456789abcdef0123456789abcdef";
const base = { host: "www.example.com", key: KEY, keyLocation: "https://www.example.com/" + KEY + ".txt" };

function fakeFetcher(status = 200, calls = []) {
    return async (url, init) => { calls.push({ url, init }); return { status, text: async () => KEY }; };
}

test("submit posts one JSON body with host, key, keyLocation, urlList", async () => {
    const calls = [];
    const urls = ["https://www.example.com/", "https://www.example.com/pricing"];
    const r = await submit({ ...base, urls, fetcher: fakeFetcher(200, calls) });
    assert.equal(r.ok, true);
    assert.equal(r.status, 200);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, ENDPOINT);
    assert.equal(calls[0].init.method, "POST");
    assert.equal(calls[0].init.headers["Content-Type"], "application/json; charset=utf-8");
    assert.deepEqual(JSON.parse(calls[0].init.body), { host: base.host, key: KEY, keyLocation: base.keyLocation, urlList: urls });
});

test("cross-host URL is refused without a request", async () => {
    const calls = [];
    const r = await submit({ ...base, urls: ["https://www.example.com/a", "https://other.example.net/b"], fetcher: fakeFetcher(200, calls) });
    assert.equal(r.ok, false);
    assert.match(r.message, /not on www\.example\.com/);
    assert.equal(calls.length, 0);
});

test("test-instance host is refused without a request", async () => {
    const calls = [];
    const host = "webpals.cloudpiston.com";
    const r = await submit({ host, key: KEY, keyLocation: "https://" + host + "/" + KEY + ".txt", urls: ["https://" + host + "/index.html"], fetcher: fakeFetcher(200, calls) });
    assert.equal(r.ok, false);
    assert.match(r.message, /test-instance host/);
    assert.equal(calls.length, 0);
});

test("more than 10,000 URLs is refused", async () => {
    const urls = Array.from({ length: MAX_URLS + 1 }, (_, i) => "https://www.example.com/p" + i);
    const r = await submit({ ...base, urls, fetcher: fakeFetcher() });
    assert.equal(r.ok, false);
    assert.match(r.message, /limit is 10000/);
});

test("403 returns the key-not-found message; each documented status has a message", async () => {
    const r = await submit({ ...base, urls: ["https://www.example.com/"], fetcher: fakeFetcher(403) });
    assert.equal(r.ok, false);
    assert.equal(r.status, 403);
    assert.match(r.message, /key is not valid.*key file not found/);
    for (const s of [200, 202, 400, 422, 429]) {
        const x = await submit({ ...base, urls: ["https://www.example.com/"], fetcher: fakeFetcher(s) });
        assert.doesNotMatch(x.message, /Unexpected/);
        assert.equal(x.ok, s === 200 || s === 202);
    }
});

test("run refuses when the key file is not reachable on production", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "indexnow-"));
    fs.mkdirSync(path.join(dir, ".palsync"));
    fs.writeFileSync(path.join(dir, ".palsync", "indexnow.json"), JSON.stringify({ key: KEY, keyLocation: base.keyLocation, createdAt: "2026-12-09" }));
    const calls = [];
    const r = await run(dir, { urls: "https://www.example.com/a", fetcher: fakeFetcher(404, calls) });
    assert.equal(r.ok, false);
    assert.match(r.message, /does not serve the key/);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].init.method, "GET");
    const dry = await run(dir, { urls: "https://www.example.com/a,https://www.example.com/b", dryRun: true, fetcher: fakeFetcher(200) });
    assert.equal(dry.ok, true);
    assert.equal(dry.body.urlList.length, 2);
});
