"use strict";
// AuditHelm bridge (src/core/audithelm.js) and its MCP tools (src/mcp/audithelmTools.js).
// The bridge is one POST per call to the CloudPiston web service. Every test below comes from
// a stated requirement: the wire format, the fixed error vocabulary, the triage and
// striking-distance shaping, and that a tool turns an AuditHelm error into a toolError result
// instead of a throw. No network: a fake fetchImpl is routed by the action in the JSON body.
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const { createClient, audithelmConfig, AuditHelmError } = require("../src/core/audithelm");
const { audithelmTools } = require("../src/mcp/audithelmTools");
const { run: cliRun } = require("../src/cli/audithelmCommand");
const credentials = require("../src/core/audithelmCredentials");
const { tmpWorkspace } = require("./helpers");

const USER = "user";
const PASS = "pass";
const API_KEY = "ahk_test";
const ENV = { AUDITHELM_CP_USER: USER, AUDITHELM_CP_PASS: PASS, AUDITHELM_API_KEY: API_KEY };
const DEFAULT_ENDPOINT = "https://secure.cloudpiston.com/cpservice/PAL-SE-1A2241C6B27-7F29B6DB";
// An empty keychain, so the env-only tests never read the real OS keychain.
const NO_KEYCHAIN = { getPassword: () => null };
const ENV_ONLY = { keychain: NO_KEYCHAIN, resolvePassword: () => ({ password: null, source: null }) };

// Fake fetch: route by the action in the JSON body. A route is {body} for a JSON response or
// {status, text} for a raw one. Every call is recorded for inspection.
function fakeFetch(routes = {}) {
    const calls = [];
    const fetchImpl = async (url, init) => {
        const body = JSON.parse(init.body);
        calls.push({ url, init, body });
        const route = routes[body.action] || {};
        const status = route.status || 200;
        if (route.text !== undefined) return { status, text: async () => route.text };
        return { status, text: async () => JSON.stringify(route.body || { ok: true }) };
    };
    fetchImpl.calls = calls;
    return fetchImpl;
}

function clientFor(routes) {
    const fetchImpl = fakeFetch(routes);
    return { fetchImpl, client: createClient({ config: audithelmConfig(ENV), fetchImpl }) };
}

async function cli(argv, options) {
    const out = [];
    const err = [];
    const write = { out: process.stdout.write, err: process.stderr.write };
    process.stdout.write = chunk => { out.push(String(chunk)); return true; };
    process.stderr.write = chunk => { err.push(String(chunk)); return true; };
    let code;
    try { code = await cliRun(argv, options); } finally {
        process.stdout.write = write.out;
        process.stderr.write = write.err;
    }
    return { code, stdout: out.join(""), stderr: err.join("") };
}

async function expectCode(promise, code) {
    await assert.rejects(promise, err => {
        assert.ok(err instanceof AuditHelmError, "expected an AuditHelmError, got " + err);
        assert.equal(err.code, code);
        assert.ok(typeof err.message === "string" && err.message.length > 0, "the error message is empty");
        return true;
    });
}

// ---------------------------------------------------------------- transport

test("call: POSTs action, apiKey and params as JSON with Basic auth to the default endpoint", async () => {
    const { fetchImpl, client } = clientFor({ listClients: { body: { ok: true, clients: [] } } });
    const res = await client.call("listClients", { page: 2 });

    assert.equal(fetchImpl.calls.length, 1);
    const sent = fetchImpl.calls[0];
    assert.equal(sent.url, DEFAULT_ENDPOINT);
    assert.equal(sent.init.method, "POST");
    assert.equal(sent.init.headers.Authorization, "Basic " + Buffer.from(USER + ":" + PASS).toString("base64"));
    assert.deepEqual(sent.body, { action: "listClients", apiKey: API_KEY, page: 2 });
    assert.deepEqual(res, { ok: true, clients: [] });
});

test("call: AUDITHELM_ENDPOINT overrides the default endpoint", async () => {
    const fetchImpl = fakeFetch({ listClients: { body: { ok: true } } });
    const config = audithelmConfig(Object.assign({}, ENV, { AUDITHELM_ENDPOINT: "https://audithelm.example.test/api" }));
    const client = createClient({ config, fetchImpl });

    await client.clients();
    assert.equal(fetchImpl.calls[0].url, "https://audithelm.example.test/api");
});

test("call: a missing credential throws not_configured before any fetch and never echoes a secret", async () => {
    const fetchImpl = fakeFetch({ listClients: { body: { ok: true } } });
    const envs = [
        { AUDITHELM_CP_PASS: PASS, AUDITHELM_API_KEY: API_KEY },
        { AUDITHELM_CP_USER: USER, AUDITHELM_API_KEY: API_KEY },
        { AUDITHELM_CP_USER: USER, AUDITHELM_CP_PASS: PASS }
    ];
    for (const env of envs) {
        const client = createClient({ config: audithelmConfig(env, ENV_ONLY), fetchImpl });
        await assert.rejects(client.clients(), err => {
            assert.equal(err.code, "not_configured");
            assert.ok(!err.message.includes(API_KEY), "the API key leaked into the message");
            assert.ok(!err.message.includes(PASS), "the password leaked into the message");
            return true;
        });
    }
    assert.equal(fetchImpl.calls.length, 0);
});

// ---------------------------------------------------------------- errors

test("call: the AuditHelm error vocabulary maps to AuditHelmError codes", async () => {
    for (const code of ["invalid_api_key", "unknown_action", "not_found"]) {
        const { client } = clientFor({ listClients: { body: { ok: false, error: code } } });
        await expectCode(client.clients(), code);
    }
    const { client } = clientFor({ startCheck: { body: { ok: false, error: "check_already_running" } } });
    await expectCode(client.call("startCheck", { clientId: "1" }), "check_already_running");
});

test("call: HTTP 401 is auth_failed and a non-JSON body is bad_response", async () => {
    const unauthorized = clientFor({ listClients: { status: 401, text: "Unauthorized" } }).client;
    await expectCode(unauthorized.clients(), "auth_failed");

    const garbage = clientFor({ listClients: { status: 200, text: "<html>not json</html>" } }).client;
    await expectCode(garbage.clients(), "bad_response");
});

// ---------------------------------------------------------------- triage

const FINDINGS = [
    { id: 1, rule: "titleMissing", status: "Open" },
    { id: 2, rule: "descriptionMissing", status: "In progress" },
    { id: 3, rule: "h1Missing", status: "Awaiting client" },
    { id: 4, rule: "canonicalRelative", status: "Awaiting platform" },
    { id: 5, rule: "brokenLink", status: "Resolved" },
    { id: 6, rule: "imgAlt", status: "Dismissed" }
];
const RESULTS = [
    { rule: "titlePresent", outcome: "healthy" },
    { rule: "descriptionPresent", outcome: "not_applicable" },
    { rule: "h1Present", outcome: "needs_attention" },
    { rule: "links", outcome: "not_evaluated" }
];

function searchConsole() {
    return {
        property: "sc-domain:acme.test",
        periodStart: "2026-10-01",
        periodEnd: "2026-10-31",
        clicks: "120",
        impressions: "4000",
        ctr: "0.03",
        position: "14.2",
        topQueries: { rows: [{ label: "seo audit", clicks: "12", impressions: "900", ctr: "0.013", position: "11.5" }] },
        topPages: { rows: [{ label: "/pricing", clicks: "30", impressions: "1200", ctr: "0.025", position: "9.1" }] }
    };
}

function triageRoutes(sc = searchConsole()) {
    return {
        getLatestCheck: { body: { ok: true, clientName: "Acme", check: { id: 9, status: "complete" } } },
        listFindings: { body: { ok: true, assignees: ["ana"], findings: FINDINGS } },
        getCheckResults: { body: { ok: true, results: RESULTS } },
        getSearchConsole: { body: { ok: true, searchConsole: sc } }
    };
}

test("triage: reads the four sources for one client and keeps only active findings and failing results", async () => {
    const { fetchImpl, client } = clientFor(triageRoutes());
    const t = await client.triage(7);

    const actions = fetchImpl.calls.map(c => c.body.action).sort();
    assert.deepEqual(actions, ["getCheckResults", "getLatestCheck", "getSearchConsole", "listFindings"]);
    for (const sent of fetchImpl.calls) assert.equal(sent.body.clientId, "7");

    assert.equal(t.ok, true);
    assert.equal(t.clientId, 7);
    assert.deepEqual(t.findings.map(f => f.id).sort((a, b) => a - b), [1, 2, 3, 4]);
    assert.equal(t.counts.findingsTotal, 6);
    assert.equal(t.counts.findingsActive, 4);
    assert.equal(t.counts.resultsTotal, 4);
    assert.equal(t.counts.resultsShown, 2);
    assert.deepEqual(t.counts.byOutcome, {
        needs_attention: 1,
        healthy: 1,
        not_applicable: 1,
        not_evaluated: 1
    });
    assert.deepEqual(t.results.map(r => r.outcome).sort(), ["needs_attention", "not_evaluated"]);
});

test("triage: all:true keeps the passing outcomes", async () => {
    const t = await clientFor(triageRoutes()).client.triage(7, { all: true });
    assert.equal(t.counts.resultsShown, 4);
    assert.deepEqual(t.results.map(r => r.outcome).sort(), ["healthy", "needs_attention", "not_applicable", "not_evaluated"]);
    assert.deepEqual(t.findings.map(f => f.id).sort((a, b) => a - b), [1, 2, 3, 4]);
});

test("triage: Search Console rows come back with numeric values and null stays null", async () => {
    const t = await clientFor(triageRoutes()).client.triage(7);
    const sc = t.searchConsole;
    assert.equal(sc.property, "sc-domain:acme.test");
    assert.strictEqual(sc.clicks, 120);
    assert.strictEqual(sc.impressions, 4000);
    assert.strictEqual(sc.ctr, 0.03);
    assert.strictEqual(sc.position, 14.2);

    const query = sc.topQueries[0];
    assert.equal(query.label, "seo audit");
    assert.strictEqual(query.clicks, 12);
    assert.strictEqual(query.impressions, 900);
    assert.strictEqual(query.ctr, 0.013);
    assert.strictEqual(query.position, 11.5);

    const page = sc.topPages[0];
    assert.equal(page.label, "/pricing");
    assert.strictEqual(page.clicks, 30);
    assert.strictEqual(page.impressions, 1200);
    assert.strictEqual(page.position, 9.1);

    const none = await clientFor(triageRoutes(null)).client.triage(7);
    assert.strictEqual(none.searchConsole, null);
});

// ---------------------------------------------------------------- striking distance

const SD_ROWS = {
    property: "sc-domain:acme.test",
    periodStart: "2026-10-01",
    periodEnd: "2026-10-31",
    topQueries: { rows: [
        { label: "q-pos-8", clicks: "10", impressions: "1000", ctr: "0.01", position: "8" },
        { label: "q-pos-20", clicks: "40", impressions: "500", ctr: "0.08", position: "20" },
        { label: "q-pos-7", clicks: "100", impressions: "5000", ctr: "0.02", position: "7" },
        { label: "q-pos-21", clicks: "10", impressions: "2000", ctr: "0.005", position: "21" },
        { label: "q-low-impressions", clicks: "0", impressions: "99", ctr: "0", position: "12" },
        { label: "q-min-impressions", clicks: "0", impressions: "100", ctr: "0", position: "12" },
        { label: "q-zero-upside", clicks: "25", impressions: "200", ctr: "0.125", position: "12" }
    ] },
    topPages: { rows: [
        { label: "/pricing", clicks: "0", impressions: "300", ctr: "0", position: "10" },
        { label: "/features", clicks: "5", impressions: "400", ctr: "0.0125", position: "15" }
    ] }
};

function sdRoutes() {
    return { getSearchConsole: { body: { ok: true, searchConsole: SD_ROWS } } };
}

test("strikingDistance: default bounds are 8-20 and 100 impressions, ranked by click upside", async () => {
    const d = await clientFor(sdRoutes()).client.strikingDistance(7);
    assert.equal(d.ok, true);
    assert.deepEqual(d.bounds, { minImpressions: 100, minPos: 8, maxPos: 20 });

    assert.deepEqual(d.queries.map(q => q.label).sort(), ["q-min-impressions", "q-pos-20", "q-pos-8", "q-zero-upside"]);
    const byLabel = Object.fromEntries(d.queries.map(q => [q.label, q]));
    assert.strictEqual(byLabel["q-pos-8"].upsideClicks, 90);
    assert.strictEqual(byLabel["q-pos-20"].upsideClicks, 10);
    assert.strictEqual(byLabel["q-min-impressions"].upsideClicks, 10);
    assert.strictEqual(byLabel["q-zero-upside"].upsideClicks, 0);
    const upside = d.queries.map(q => q.upsideClicks);
    for (let i = 1; i < upside.length; i++) {
        assert.ok(upside[i - 1] >= upside[i], "queries are not sorted by upsideClicks descending");
    }

    assert.deepEqual(d.pages.map(p => p.label), ["/features", "/pricing"]);
    assert.strictEqual(d.pages[0].upsideClicks, 35);
    assert.strictEqual(d.pages[1].upsideClicks, 30);
    assert.equal(d.totals.queries, 4);
    assert.equal(d.totals.pages, 2);
});

test("strikingDistance: custom bounds select a different window", async () => {
    const d = await clientFor(sdRoutes()).client.strikingDistance(7, { minImpressions: 1000, minPos: 1, maxPos: 8 });
    assert.deepEqual(d.bounds, { minImpressions: 1000, minPos: 1, maxPos: 8 });
    assert.deepEqual(d.queries.map(q => q.label), ["q-pos-7", "q-pos-8"]);
    assert.strictEqual(d.queries[0].upsideClicks, 400);
    assert.strictEqual(d.queries[1].upsideClicks, 90);
    assert.deepEqual(d.pages, []);
});

test("strikingDistance: minPos above maxPos is invalid_input and sends nothing", async () => {
    const { fetchImpl, client } = clientFor(sdRoutes());
    await expectCode(client.strikingDistance(7, { minPos: 20, maxPos: 8 }), "invalid_input");
    assert.equal(fetchImpl.calls.length, 0);
});

test("strikingDistance: no Search Console data gives empty lists and ok", async () => {
    const d = await clientFor({ getSearchConsole: { body: { ok: true, searchConsole: null } } })
        .client.strikingDistance(7);
    assert.equal(d.ok, true);
    assert.deepEqual(d.queries, []);
    assert.deepEqual(d.pages, []);
});

const QP_ROWS = Object.assign({}, SD_ROWS, {
    queryPages: [
        // /a: upside 90 + 10 = 100
        { query: "a-big", page: "https://acme.test/a", clicks: "10", impressions: "1000", ctr: "0.01", position: "8" },
        { query: "a-small", page: "https://acme.test/a", clicks: "40", impressions: "500", ctr: "0.08", position: "20" },
        // /b: upside 150
        { query: "b-only", page: "https://acme.test/b", clicks: "50", impressions: "2000", ctr: "0.025", position: "11.4" },
        // the same query ranking on a second URL stays under that URL
        { query: "a-big", page: "https://acme.test/c", clicks: "0", impressions: "100", ctr: "0", position: "15" },
        // excluded: position 7.9, position 20.1, impressions 99
        { query: "too-high", page: "https://acme.test/a", clicks: "0", impressions: "9000", ctr: "0", position: "7.9" },
        { query: "too-low", page: "https://acme.test/b", clicks: "0", impressions: "9000", ctr: "0", position: "20.1" },
        { query: "too-few", page: "https://acme.test/d", clicks: "0", impressions: "99", ctr: "0", position: "12" }
    ]
});

test("strikingDistance: queryPages groups queries by exact page URL, pages and queries by upside", async () => {
    const d = await clientFor({ getSearchConsole: { body: { ok: true, searchConsole: QP_ROWS } } })
        .client.strikingDistance(7);
    assert.equal(d.ok, true);
    assert.strictEqual(d.groupedByPage, true);
    assert.strictEqual(d.queries, undefined);
    assert.deepEqual(d.pages.map(p => p.page), ["https://acme.test/b", "https://acme.test/a", "https://acme.test/c"]);
    assert.deepEqual(d.pages.map(p => p.upsideClicks), [150, 100, 10]);
    assert.deepEqual(d.pages[1].queries.map(q => [q.query, q.upsideClicks]), [["a-big", 90], ["a-small", 10]]);
    assert.strictEqual(d.pages[0].queries[0].position, 11.4);
    assert.strictEqual(d.pages[0].impressions, 2000);
    assert.deepEqual(d.totals, { queries: 4, pages: 3, upsideClicks: 260 });
    assert.deepEqual(d.period, { start: "2026-10-01", end: "2026-10-31", property: "sc-domain:acme.test" });
});

test("strikingDistance: empty or missing queryPages falls back to the two ungrouped lists", async () => {
    for (const sc of [Object.assign({}, SD_ROWS, { queryPages: [] }), SD_ROWS]) {
        const d = await clientFor({ getSearchConsole: { body: { ok: true, searchConsole: sc } } })
            .client.strikingDistance(7);
        assert.strictEqual(d.groupedByPage, false);
        assert.deepEqual(d.pages.map(p => p.label), ["/features", "/pricing"]);
        assert.equal(d.queries.length, 4);
    }
    const none = await clientFor({ getSearchConsole: { body: { ok: true, searchConsole: null } } })
        .client.strikingDistance(7);
    assert.strictEqual(none.groupedByPage, false);
});

// ---------------------------------------------------------------- updateFinding

test("updateFinding: dismissing needs a reason, and the reason reaches the request body", async () => {
    const missing = clientFor({ updateFinding: { body: { ok: true } } });
    await expectCode(missing.client.updateFinding({ findingId: 3, status: "Dismissed" }), "invalid_input");
    assert.equal(missing.fetchImpl.calls.length, 0);

    const { fetchImpl, client } = clientFor({ updateFinding: { body: { ok: true, updated: true } } });
    const res = await client.updateFinding({ findingId: 3, status: "Dismissed", dismissReason: "duplicate of finding 2" });
    assert.deepEqual(res, { ok: true, updated: true });
    assert.equal(fetchImpl.calls.length, 1);
    const body = fetchImpl.calls[0].body;
    assert.equal(body.action, "updateFinding");
    assert.equal(body.findingId, "3");
    assert.equal(body.status, "Dismissed");
    assert.equal(body.dismissReason, "duplicate of finding 2");
});

test("CLI update-finding --proposal: a valid APPROVED named-finding call goes through once", async () => {
    const ws = tmpWorkspace({ "proposals/042-fix-title.md": proposalFixture({}) });
    try {
        const fetchImpl = fakeFetch({ updateFinding: { body: { ok: true, updated: true } } });
        const r = await cli(["update-finding", "42", "--dir", ws, "--proposal", "042", "--status", "In progress", "--note", "pal-growth: fix in progress"],
            { env: ENV, fetchImpl, ...ENV_ONLY });

        assert.equal(r.code, 0, r.stderr);
        assert.equal(fetchImpl.calls.length, 1);
        assert.equal(fetchImpl.calls[0].body.findingId, "42");
        assert.equal(fetchImpl.calls[0].body.status, "In progress");
        assert.ok(!("proposalId" in fetchImpl.calls[0].body), "proposalId must not reach the AuditHelm API");
    } finally { fs.rmSync(ws, { recursive: true, force: true }); }
});

test("CLI update-finding --proposal: out-of-scope calls exit 2 with no request", async () => {
    const cases = [
        { name: "missing proposal", files: {}, argv: ["42", "--proposal", "042", "--note", "x"], match: /does not exist/ },
        { name: "not APPROVED", files: { "proposals/042-fix-title.md": proposalFixture({ status: "DRAFT" }) }, argv: ["42", "--proposal", "042", "--note", "x"], match: /not APPROVED/ },
        { name: "finding not named", files: { "proposals/042-fix-title.md": proposalFixture({ finding: "`none`" }) }, argv: ["42", "--proposal", "042", "--note", "x"], match: /does not name finding 42/ },
        { name: "status Resolved", files: { "proposals/042-fix-title.md": proposalFixture({}) }, argv: ["42", "--proposal", "042", "--status", "Resolved"], match: /may only set status In progress/ },
        { name: "assignee given", files: { "proposals/042-fix-title.md": proposalFixture({}) }, argv: ["42", "--proposal", "042", "--assignee", "someone", "--note", "x"], match: /may not set assignee/ },
        { name: "dismissReason given", files: { "proposals/042-fix-title.md": proposalFixture({}) }, argv: ["42", "--proposal", "042", "--dismiss-reason", "duplicate", "--note", "x"], match: /may not set dismissReason/ },
        { name: "malformed --proposal", files: { "proposals/042-fix-title.md": proposalFixture({}) }, argv: ["42", "--proposal", "42", "--note", "x"], match: /3-digit proposal id/ }
    ];
    for (const c of cases) {
        const ws = tmpWorkspace(c.files);
        try {
            const fetchImpl = fakeFetch({ updateFinding: { body: { ok: true } } });
            const r = await cli(["update-finding", ...c.argv, "--dir", ws], { env: ENV, fetchImpl, ...ENV_ONLY });

            assert.equal(r.code, 2, c.name + ": exit 2, got stdout " + r.stdout);
            assert.match(r.stderr, c.match, c.name + ": error names the failed condition");
            assert.equal(fetchImpl.calls.length, 0, c.name + ": refusal makes no request");
        } finally { fs.rmSync(ws, { recursive: true, force: true }); }
    }
});

test("CLI update-finding --proposal: blank and duplicate values and extra positionals are refused", async () => {
    const ws = tmpWorkspace({ "proposals/042-fix-title.md": proposalFixture({}) });
    try {
        const fetchImpl = fakeFetch({ updateFinding: { body: { ok: true } } });
        const blank = await cli(["update-finding", "42", "--dir", ws, "--proposal=", "--note", "x"], { env: ENV, fetchImpl, ...ENV_ONLY });
        assert.equal(blank.code, 2);
        assert.match(blank.stderr, /non-empty value/);

        const blankArg = await cli(["update-finding", "42", "--dir", ws, "--proposal", "", "--note", "x"], { env: ENV, fetchImpl, ...ENV_ONLY });
        assert.equal(blankArg.code, 2);
        assert.match(blankArg.stderr, /non-empty value/);

        const dup = await cli(["update-finding", "42", "--dir", ws, "--proposal", "042", "--proposal", "042", "--note", "x"], { env: ENV, fetchImpl, ...ENV_ONLY });
        assert.equal(dup.code, 2);
        assert.match(dup.stderr, /only once/);

        const extra = await cli(["update-finding", "42", "43", "--dir", ws, "--proposal", "042", "--note", "x"], { env: ENV, fetchImpl, ...ENV_ONLY });
        assert.equal(extra.code, 2);
        assert.match(extra.stderr, /exactly one findingId/);

        assert.equal(fetchImpl.calls.length, 0);
    } finally { fs.rmSync(ws, { recursive: true, force: true }); }
});

test("CLI update-finding: a missing value never consumes a recognized flag, and unguarded calls keep prior behavior (spec 58 review)", async () => {
    const ws = tmpWorkspace({ "proposals/042-fix-title.md": proposalFixture({}) });
    try {
        const fetchImpl = fakeFetch({ updateFinding: { body: { ok: true } } });

        // `--note --proposal=042`: the flag right after --note is a missing value.
        const swallowed = await cli(["update-finding", "42", "--dir", ws, "--proposal", "042", "--note", "--proposal=042"],
            { env: ENV, fetchImpl, ...ENV_ONLY });
        assert.equal(swallowed.code, 2);
        assert.match(swallowed.stderr, /requires a value \(got a flag\)/);
        assert.equal(fetchImpl.calls.length, 0);

        // Unguarded compatibility: blank --note= and extra positionals behave as
        // before (the call goes through; no proposal checks run).
        const legacy = await cli(["update-finding", "42", "43", "--dir", ws, "--note=", "--json"],
            { env: ENV, fetchImpl, ...ENV_ONLY });
        assert.equal(legacy.code, 0, legacy.stderr);
        assert.equal(fetchImpl.calls.length, 1);
        assert.equal(fetchImpl.calls[0].body.findingId, "42");
        assert.equal(fetchImpl.calls[0].body.note, "");
    } finally { fs.rmSync(ws, { recursive: true, force: true }); }
});

test("CLI update-finding: --note before --proposal never runs unguarded, either flag order (spec 58 review finding 1)", async () => {
    const ws = tmpWorkspace({ "proposals/042-fix-title.md": proposalFixture({}) });
    try {
        const fetchImpl = fakeFetch({ updateFinding: { body: { ok: true } } });

        // `--note --proposal 042` (space form, --proposal after the value flag):
        // --note must not swallow `--proposal`; the call is refused with no request.
        const noteFirst = await cli(["update-finding", "42", "--dir", ws, "--note", "--proposal", "042"],
            { env: ENV, fetchImpl, ...ENV_ONLY });
        assert.equal(noteFirst.code, 2);
        assert.match(noteFirst.stderr, /--note requires a value \(got a flag\)/);
        assert.equal(fetchImpl.calls.length, 0);

        // `--proposal 042 --note --x`: a later value flag swallows nothing either.
        const proposalFirst = await cli(["update-finding", "42", "--dir", ws, "--proposal", "042", "--note", "--x"],
            { env: ENV, fetchImpl, ...ENV_ONLY });
        assert.equal(proposalFirst.code, 2);
        assert.match(proposalFirst.stderr, /--note requires a value \(got a flag\)/);
        assert.equal(fetchImpl.calls.length, 0);

        // Unguarded compatibility is kept for other calls (no --proposal token
        // in a value position): blank --note= still goes through with one call.
        const legacy = await cli(["update-finding", "42", "--dir", ws, "--note=", "--json"],
            { env: ENV, fetchImpl, ...ENV_ONLY });
        assert.equal(legacy.code, 0, legacy.stderr);
        assert.equal(fetchImpl.calls.length, 1);
    } finally { fs.rmSync(ws, { recursive: true, force: true }); }
});

test("CLI update-finding --proposal: value checks do not depend on flag order (spec 58 re-review 3)", async () => {
    const ws = tmpWorkspace({ "proposals/042-fix-title.md": proposalFixture({}) });
    try {
        const fetchImpl = fakeFetch({ updateFinding: { body: { ok: true } } });
        const run = (args) => cli(["update-finding", "42", "--dir", ws, ...args], { env: ENV, fetchImpl, ...ENV_ONLY });

        // A blank value before --proposal is refused, as after it.
        for (const args of [["--note=", "--proposal", "042"], ["--proposal", "042", "--note="]]) {
            const r = await run(args);
            assert.equal(r.code, 2, args.join(" "));
            assert.match(r.stderr, /non-empty value/);
        }
        // A repeated value flag cannot hide a blank value, in either order.
        for (const args of [["--note", "", "--note", "x", "--proposal", "042"], ["--proposal", "042", "--note", "x", "--note", "y"]]) {
            const r = await run(args);
            assert.equal(r.code, 2, args.join(" "));
            assert.match(r.stderr, /non-empty value|only once/);
        }
        // A separate flag token in a value position is refused, before or after --proposal.
        for (const args of [["--note", "--x", "--proposal", "042"], ["--proposal", "042", "--note", "--x"]]) {
            const r = await run(args);
            assert.equal(r.code, 2, args.join(" "));
            assert.match(r.stderr, /requires a value \(got a flag\)/);
        }
        assert.equal(fetchImpl.calls.length, 0);

        // An inline value is a literal note, in either order, and passes the guard.
        for (const args of [["--note=--x", "--proposal", "042", "--json"], ["--proposal", "042", "--note=--x", "--json"]]) {
            const r = await run(args);
            assert.equal(r.code, 0, r.stderr);
        }
        assert.equal(fetchImpl.calls.length, 2);
        assert.equal(fetchImpl.calls[0].body.note, "--x");
        assert.equal(fetchImpl.calls[1].body.note, "--x");

        // An inherited object key is a literal note, never a flag, in either order.
        for (const args of [["--note", "constructor", "--proposal", "042", "--json"], ["--proposal", "042", "--note", "constructor", "--json"]]) {
            const r = await run(args);
            assert.equal(r.code, 0, r.stderr);
        }
        assert.equal(fetchImpl.calls.length, 4);
        assert.equal(fetchImpl.calls[3].body.note, "constructor");
    } finally { fs.rmSync(ws, { recursive: true, force: true }); }
});

test("audithelm_update_finding: a bare number in explanatory text never authorizes an update (spec 58 review finding 3)", async () => {
    const cases = [
        { name: "explanatory trailing number", finding: "`none` (related to 42)", args: { findingId: 42, proposalId: "042", note: "x" } },
        { name: "prose numbers only", finding: "`related to 42 and 99`", args: { findingId: 42, proposalId: "042", note: "x" } },
        { name: "hash form without parenthetical", finding: "`#42`", args: { findingId: 42, proposalId: "042", note: "x" } },
        { name: "bare number without parenthetical", finding: "`42`", args: { findingId: 42, proposalId: "042", note: "x" } }
    ];
    for (const c of cases) {
        const ws = tmpWorkspace({ "proposals/042-fix-title.md": proposalFixture({ finding: c.finding }) });
        try {
            const { fetchImpl, client } = clientFor({ updateFinding: { body: { ok: true } } });
            const tool = audithelmTools(ENV).find(t => t.name === "audithelm_update_finding");
            const out = await tool.run({ audithelmClient: client, workspaceDir: ws }, c.args);

            assert.equal(out.toolError, true, c.name + ": refused call is a toolError");
            assert.equal(out.error, "invalid_input", c.name + ": refused call is invalid_input");
            assert.match(out.message, /does not name finding 42/, c.name + ": error names the failed condition");
            assert.equal(fetchImpl.calls.length, 0, c.name + ": refusal makes no request");
        } finally { fs.rmSync(ws, { recursive: true, force: true }); }
    }

    // Positive control at equal strength: the documented entry forms still pass.
    for (const finding of ["`#42 (titleMissing, high_impact)`", "`finding 42 (titleMissing, high_impact)`"]) {
        const ws = tmpWorkspace({ "proposals/042-fix-title.md": proposalFixture({ finding }) });
        try {
            const { fetchImpl, client } = clientFor({ updateFinding: { body: { ok: true } } });
            const tool = audithelmTools(ENV).find(t => t.name === "audithelm_update_finding");
            const out = await tool.run({ audithelmClient: client, workspaceDir: ws },
                { findingId: 42, proposalId: "042", note: "x" });
            assert.equal(out.toolError, undefined, finding + ": documented entry goes through");
            assert.equal(fetchImpl.calls.length, 1, finding + ": documented entry makes one request");
        } finally { fs.rmSync(ws, { recursive: true, force: true }); }
    }
});

test("updateFinding: an unknown status and a non-integer id are rejected before any request", async () => {
    const { fetchImpl, client } = clientFor({ updateFinding: { body: { ok: true } } });
    await expectCode(client.updateFinding({ findingId: 3, status: "Bogus" }), "invalid_input");
    await expectCode(client.updateFinding({ findingId: 1.5, note: "hi" }), "invalid_input");
    await expectCode(client.updateFinding({ findingId: "abc", note: "hi" }), "invalid_input");
    assert.equal(fetchImpl.calls.length, 0);
});

// ---------------------------------------------------------------- recheck

test("recheck: check_already_running resolves to already_running instead of throwing", async () => {
    const { client } = clientFor({ startCheck: { body: { ok: false, error: "check_already_running" } } });
    const res = await client.recheck(4);
    assert.equal(res.ok, true);
    assert.equal(res.state, "already_running");
});

test("recheck: a normal startCheck response comes back unchanged", async () => {
    const started = { ok: true, clientId: 4, status: "queued" };
    const { client } = clientFor({ startCheck: { body: started } });
    assert.deepEqual(await client.recheck(4), started);
});

// ---------------------------------------------------------------- crawler reads

test("crawlPages and dataForSeo send the getCrawlPages and getDataForSeo actions", async () => {
    const { fetchImpl, client } = clientFor({
        getCrawlPages: { body: { ok: true, pages: [{ url: "https://acme.test/", status: 200 }] } },
        getDataForSeo: { body: { ok: true, backlinks: 12 } }
    });
    const pages = await client.crawlPages(5);
    const seo = await client.dataForSeo(6);

    assert.equal(pages.pages[0].url, "https://acme.test/");
    assert.equal(seo.backlinks, 12);
    assert.deepEqual(fetchImpl.calls.map(c => c.body.action), ["getCrawlPages", "getDataForSeo"]);
    assert.equal(fetchImpl.calls[0].body.clientId, "5");
    assert.equal(fetchImpl.calls[1].body.clientId, "6");
});

// ---------------------------------------------------------------- keyword metrics

const METRICS = {
    ok: true,
    rows: [
        {
            keyword: "garage shelving", searchVolume: 720, monthlySearches: 710, cpc: 1.25, competition: "LOW",
            keywordDifficulty: 12, difficultyError: null, location: "Utah,United States", locationCode: "21133",
            difficultyLocation: "United States", fetchedAt: "2026-12-04T10:00:00Z", fromCache: false
        },
        {
            keyword: "polished concrete, utah", searchVolume: null, monthlySearches: null, cpc: null, competition: null,
            keywordDifficulty: null, difficultyError: "Labs timeout", location: "Utah,United States", locationCode: "21133",
            difficultyLocation: "United States", fetchedAt: "2026-12-04T10:00:00Z", fromCache: true
        }
    ],
    cost: 0.102,
    location: "Utah,United States",
    locationCode: "21133",
    difficultyLocation: "United States",
    language: "en"
};

test("keywordMetrics: sends getKeywordMetrics with keywords as an array and passes rows through", async () => {
    const { fetchImpl, client } = clientFor({ getKeywordMetrics: { body: METRICS } });
    const res = await client.keywordMetrics(7, {
        keywords: ["garage shelving", "polished concrete, utah"],
        location: "Utah",
        language: "es",
        refresh: true
    });

    assert.equal(fetchImpl.calls.length, 1);
    const sent = fetchImpl.calls[0].body;
    assert.equal(sent.action, "getKeywordMetrics");
    assert.equal(sent.clientId, "7");
    assert.deepEqual(sent.keywords, ["garage shelving", "polished concrete, utah"]);
    assert.equal(sent.location, "Utah");
    assert.equal(sent.language, "es");
    assert.equal(sent.refresh, true);
    assert.deepEqual(res, METRICS);
    assert.strictEqual(res.rows[1].searchVolume, null);
});

test("keywordMetrics: optional location, language and refresh are omitted, so the pal defaults apply", async () => {
    const { fetchImpl, client } = clientFor({ getKeywordMetrics: { body: { ok: true, rows: [] } } });
    await client.keywordMetrics(7, { keywords: ["seo audit"] });

    const sent = fetchImpl.calls[0].body;
    assert.equal("location" in sent, false);
    assert.equal("language" in sent, false);
    assert.equal("refresh" in sent, false);
});

test("keywordMetrics: more than 1000 keywords is keyword_cap and sends nothing", async () => {
    const { fetchImpl, client } = clientFor({});
    const keywords = Array.from({ length: 1001 }, (_, i) => "kw " + i);
    await expectCode(client.keywordMetrics(7, { keywords }), "keyword_cap");
    assert.equal(fetchImpl.calls.length, 0);
});

test("keywordMetrics: an older AuditHelm without the action says to update it", async () => {
    const { client } = clientFor({ getKeywordMetrics: { body: { ok: false, error: "unknown_action" } } });
    await assert.rejects(client.keywordMetrics(7, { keywords: ["seo audit"] }), err => {
        assert.equal(err.code, "unknown_action");
        assert.match(err.message, /deployed AuditHelm pal is older/);
        return true;
    });
});

test("CLI dataforseo: prints CrUX field data with scope next to the lab score", async () => {
    const ws = tmpWorkspace();
    credentials.writeLink(ws, { clientId: 7, host: "acme.test" });
    const body = { ok: true, clientId: 7, dataForSeo: {
        period: "2026-11", checkId: 3, completedAt: "2026-11-30 10:00",
        backlinks: { backlinks: 10, referringDomains: 4, newReferringDomains: 1, lostReferringDomains: 0, rank: 12 },
        pageSpeed: [
            { url: "https://acme.test/", rank: 1, labState: "complete", labScore: 91, fieldState: "complete", fieldScope: "page",
                lcpMs: 2300, inpMs: 180, cls: "0.05", lcpRating: "good", inpRating: "good", clsRating: "good" },
            { url: "https://acme.test/a", rank: 2, labState: "complete", labScore: 70, fieldState: "complete", fieldScope: "origin",
                lcpMs: 3100, inpMs: 250, cls: "0.2", lcpRating: "needs_improvement", inpRating: "needs_improvement", clsRating: "poor" },
            { url: "https://acme.test/b", rank: 3, labState: "failed", labScore: 0, fieldState: "nodata", fieldScope: "none" }
        ] } };
    try {
        const r = await cli(["dataforseo", "--dir", ws], { env: ENV, fetchImpl: fakeFetch({ getDataForSeo: { body } }), ...ENV_ONLY });
        assert.equal(r.code, 0, r.stderr);
        assert.match(r.stdout, /field LCP 2300 ms good, INP 180 ms good, CLS 0\.05 good \| lab 91 {2}https:\/\/acme\.test\/\n/);
        assert.match(r.stdout, /field \(whole site\) LCP 3100 ms needs_improvement, INP 250 ms needs_improvement, CLS 0\.2 poor \| lab 70/);
        assert.match(r.stdout, /field nodata \| lab failed {2}https:\/\/acme\.test\/b/);
    } finally {
        fs.rmSync(ws, { recursive: true, force: true });
    }
});

test("CLI keyword-metrics: one positional per keyword keeps commas, linked client, flags reach the action", async () => {
    const ws = tmpWorkspace();
    credentials.writeLink(ws, { clientId: 7, host: "acme.test" });
    const options = fetchImpl => ({ env: ENV, fetchImpl, keychain: NO_KEYCHAIN, resolvePassword: () => ({ password: null, source: null }) });
    try {
        const fetchImpl = fakeFetch({ getKeywordMetrics: { body: METRICS } });
        const r = await cli(["keyword-metrics", "garage shelving", "polished concrete, utah",
            "--location", "Utah", "--language", "es", "--refresh", "--json", "--dir", ws], options(fetchImpl));
        assert.equal(r.code, 0, r.stderr);
        const sent = fetchImpl.calls[0].body;
        assert.equal(sent.clientId, "7");
        assert.deepEqual(sent.keywords, ["garage shelving", "polished concrete, utah"]);
        assert.equal(sent.location, "Utah");
        assert.equal(sent.language, "es");
        assert.equal(sent.refresh, true);
        assert.deepEqual(JSON.parse(r.stdout), METRICS);

        const explicit = fakeFetch({ getKeywordMetrics: { body: METRICS } });
        const r2 = await cli(["keyword-metrics", "9", "kw", "--json", "--dir", ws], options(explicit));
        assert.equal(r2.code, 0, r2.stderr);
        assert.equal(explicit.calls[0].body.clientId, "9");
        assert.deepEqual(explicit.calls[0].body.keywords, ["kw"]);

        const human = await cli(["keyword-metrics", "garage shelving", "--dir", ws], options(fakeFetch({ getKeywordMetrics: { body: METRICS } })));
        assert.equal(human.code, 0, human.stderr);
        assert.match(human.stdout, /garage shelving {2}volume 720/);
        assert.match(human.stdout, /volume null/);
        assert.match(human.stdout, /cost 0.102/);
    } finally {
        fs.rmSync(ws, { recursive: true, force: true });
    }
});

// ---------------------------------------------------------------- keyword ideas

const IDEAS = {
    ok: true,
    rows: [
        {
            keyword: "garage shelving systems", searchVolume: 320, monthlySearches: 310, cpc: 1.1, competition: "LOW",
            keywordDifficulty: null, location: "Utah,United States", locationCode: "21133",
            fetchedAt: "2026-12-04T10:00:00Z", fromCache: false, source: "google_ads",
            seedKeyword: "garage shelving", domain: null, rankPosition: null, rankUrl: null
        },
        {
            keyword: "wall mounted garage shelving", searchVolume: null, monthlySearches: null, cpc: null, competition: null,
            keywordDifficulty: null, location: "Utah,United States", locationCode: "21133",
            fetchedAt: "2026-12-04T10:00:00Z", fromCache: true, source: "google_ads",
            seedKeyword: "garage shelving", domain: null, rankPosition: null, rankUrl: null
        }
    ],
    cost: 0.09,
    mode: "seeds",
    location: "Utah,United States",
    locationCode: "21133",
    language: "en",
    truncated: false
};

test("keywordIdeas: sends getKeywordIdeas with mode and seeds as an array and passes the response through", async () => {
    const { fetchImpl, client } = clientFor({ getKeywordIdeas: { body: IDEAS } });
    const res = await client.keywordIdeas(7, {
        mode: "seeds",
        seeds: ["garage shelving", "polished concrete, utah"],
        location: "Utah",
        language: "es",
        limit: 50,
        minVolume: 10,
        refresh: true
    });

    assert.equal(fetchImpl.calls.length, 1);
    const sent = fetchImpl.calls[0].body;
    assert.equal(sent.action, "getKeywordIdeas");
    assert.equal(sent.clientId, "7");
    assert.equal(sent.mode, "seeds");
    assert.deepEqual(sent.seeds, ["garage shelving", "polished concrete, utah"]);
    assert.equal(sent.location, "Utah");
    assert.equal(sent.language, "es");
    assert.equal(sent.limit, 50);
    assert.equal(sent.minVolume, 10);
    assert.equal(sent.refresh, true);
    assert.deepEqual(res, IDEAS);
    assert.strictEqual(res.rows[1].searchVolume, null);
});

test("keywordIdeas: optional params are omitted, so the pal defaults apply", async () => {
    const { fetchImpl, client } = clientFor({ getKeywordIdeas: { body: { ok: true, rows: [] } } });
    await client.keywordIdeas(7, { mode: "site" });

    const sent = fetchImpl.calls[0].body;
    for (const key of ["domain", "competitorDomain", "location", "language", "limit", "minVolume", "refresh", "seeds"]) {
        assert.equal(key in sent, false, key + " was sent");
    }
});

test("keywordIdeas: site and competitor_ranked send domain; gap sends competitorDomain", async () => {
    const { fetchImpl, client } = clientFor({ getKeywordIdeas: { body: { ok: true, rows: [] } } });
    await client.keywordIdeas(7, { mode: "site", domain: "acme.test" });
    await client.keywordIdeas(7, { mode: "competitor_ranked", domain: "acme.test" });
    await client.keywordIdeas(7, { mode: "gap", competitorDomain: "rival.test" });

    assert.equal(fetchImpl.calls[0].body.domain, "acme.test");
    assert.equal(fetchImpl.calls[1].body.domain, "acme.test");
    assert.equal(fetchImpl.calls[2].body.competitorDomain, "rival.test");
    assert.equal("domain" in fetchImpl.calls[2].body, false);
});

test("keywordIdeas: an invalid mode is bad_mode and sends nothing", async () => {
    const { fetchImpl, client } = clientFor({});
    await expectCode(client.keywordIdeas(7, {}), "bad_mode");
    await expectCode(client.keywordIdeas(7, { mode: "bogus" }), "bad_mode");
    assert.equal(fetchImpl.calls.length, 0);
});

test("keywordIdeas: more than 20 seeds is seed_cap and no seeds is invalid_input, sending nothing", async () => {
    const { fetchImpl, client } = clientFor({});
    const seeds = Array.from({ length: 21 }, (_, i) => "seed " + i);
    await expectCode(client.keywordIdeas(7, { mode: "seeds", seeds }), "seed_cap");
    await expectCode(client.keywordIdeas(7, { mode: "seeds", seeds: [] }), "invalid_input");
    assert.equal(fetchImpl.calls.length, 0);
});

test("keywordIdeas: competitor_ranked needs domain and gap needs competitorDomain, bad_domain with no request", async () => {
    const { fetchImpl, client } = clientFor({});
    await expectCode(client.keywordIdeas(7, { mode: "competitor_ranked" }), "bad_domain");
    await expectCode(client.keywordIdeas(7, { mode: "gap" }), "bad_domain");
    assert.equal(fetchImpl.calls.length, 0);
});

test("keywordIdeas: an older AuditHelm without the action says to update it", async () => {
    const { client } = clientFor({ getKeywordIdeas: { body: { ok: false, error: "unknown_action" } } });
    await assert.rejects(client.keywordIdeas(7, { mode: "seeds", seeds: ["seo audit"] }), err => {
        assert.equal(err.code, "unknown_action");
        assert.match(err.message, /deployed AuditHelm pal is older/);
        return true;
    });
});

test("keywordIdeas: unknown_action names both causes, the action, mode, and key inputs, and keeps code and status", async () => {
    const { client } = clientFor({ getKeywordIdeas: { status: 200, body: { ok: false, error: "unknown_action" } } });
    await assert.rejects(client.keywordIdeas(7, { mode: "gap", competitorDomain: "rival.test", limit: 50 }), err => {
        assert.equal(err.code, "unknown_action");
        assert.match(err.message, /getKeywordIdeas/);
        assert.match(err.message, /mode=gap/);
        assert.match(err.message, /competitorDomain=rival\.test/);
        assert.match(err.message, /limit=50/);
        assert.match(err.message, /older/);
        assert.match(err.message, /rejected an input value or failed internally/);
        return true;
    });
    await assert.rejects(client.keywordIdeas(7, { mode: "seeds", seeds: ["a", "b", "c"] }), err => {
        assert.match(err.message, /seeds=3/);
        assert.doesNotMatch(err.message, /a, b/);
        return true;
    });
});

test("CLI keyword-ideas: one positional per seed keeps commas, linked client, flags reach the action", async () => {
    const ws = tmpWorkspace();
    credentials.writeLink(ws, { clientId: 7, host: "acme.test" });
    const options = fetchImpl => ({ env: ENV, fetchImpl, keychain: NO_KEYCHAIN, resolvePassword: () => ({ password: null, source: null }) });
    try {
        const fetchImpl = fakeFetch({ getKeywordIdeas: { body: IDEAS } });
        const r = await cli(["keyword-ideas", "garage shelving", "polished concrete, utah", "--mode", "seeds",
            "--location", "Utah", "--language", "es", "--limit", "50", "--min-volume", "10", "--refresh", "--json", "--dir", ws], options(fetchImpl));
        assert.equal(r.code, 0, r.stderr);
        const sent = fetchImpl.calls[0].body;
        assert.equal(sent.clientId, "7");
        assert.equal(sent.mode, "seeds");
        assert.deepEqual(sent.seeds, ["garage shelving", "polished concrete, utah"]);
        assert.equal(sent.location, "Utah");
        assert.equal(sent.language, "es");
        assert.equal(sent.limit, 50);
        assert.equal(sent.minVolume, 10);
        assert.equal(sent.refresh, true);
        assert.deepEqual(JSON.parse(r.stdout), IDEAS);

        const explicit = fakeFetch({ getKeywordIdeas: { body: IDEAS } });
        const r2 = await cli(["keyword-ideas", "9", "--mode", "site", "--domain", "acme.test", "--json", "--dir", ws], options(explicit));
        assert.equal(r2.code, 0, r2.stderr);
        assert.equal(explicit.calls[0].body.clientId, "9");
        assert.equal(explicit.calls[0].body.mode, "site");
        assert.equal(explicit.calls[0].body.domain, "acme.test");
        assert.equal("seeds" in explicit.calls[0].body, false);

        const ranked = Object.assign({}, IDEAS, {
            mode: "competitor_ranked",
            rows: [Object.assign({}, IDEAS.rows[0], { rankPosition: 4, rankUrl: "https://acme.test/shelving" })]
        });
        const human = await cli(["keyword-ideas", "--mode", "competitor_ranked", "--domain", "acme.test", "--dir", ws],
            options(fakeFetch({ getKeywordIdeas: { body: ranked } })));
        assert.equal(human.code, 0, human.stderr);
        assert.match(human.stdout, /garage shelving systems {2}volume 320/);
        assert.match(human.stdout, /rank 4 https:\/\/acme\.test\/shelving/);
        assert.match(human.stdout, /cost 0.09/);
    } finally {
        fs.rmSync(ws, { recursive: true, force: true });
    }
});

// ---------------------------------------------------------------- MCP tools

test("audithelmTools: none without the three env vars, twenty-four when all three are set", () => {
    assert.deepEqual(audithelmTools({}, ENV_ONLY), []);
    assert.deepEqual(audithelmTools({ AUDITHELM_CP_USER: USER, AUDITHELM_CP_PASS: PASS }, ENV_ONLY), []);

    const names = audithelmTools(ENV).map(t => t.name).sort();
    assert.deepEqual(names, [
        "audithelm_add_target_keyword",
        "audithelm_ai_visibility",
        "audithelm_backlinks",
        "audithelm_checklist",
        "audithelm_clients",
        "audithelm_crawl_pages",
        "audithelm_dataforseo",
        "audithelm_gsc_daily",
        "audithelm_index_status",
        "audithelm_keyword_ideas",
        "audithelm_keyword_metrics",
        "audithelm_link_checks",
        "audithelm_page_facts",
        "audithelm_recheck",
        "audithelm_reports",
        "audithelm_requirements",
        "audithelm_search_console",
        "audithelm_set_checklist_item",
        "audithelm_set_keyword_topics",
        "audithelm_set_target_keyword_status",
        "audithelm_striking_distance",
        "audithelm_target_keywords",
        "audithelm_triage",
        "audithelm_update_finding"
    ]);
});

test("audithelmTools: keyword_ideas is listed directly after keyword_metrics", () => {
    const names = audithelmTools(ENV).map(t => t.name);
    assert.equal(names[names.indexOf("audithelm_keyword_metrics") + 1], "audithelm_keyword_ideas");
});

test("audithelmTools: run uses ctx.audithelmClient and returns a JSON message", async () => {
    const { fetchImpl, client } = clientFor({
        listClients: { body: { ok: true, clients: [{ id: 1, name: "Acme" }] } }
    });
    const tool = audithelmTools(ENV).find(t => t.name === "audithelm_clients");
    const out = await tool.run({ audithelmClient: client }, {});

    assert.equal(fetchImpl.calls.length, 1);
    assert.equal(out.ok, true);
    assert.deepEqual(JSON.parse(out.message).clients, [{ id: 1, name: "Acme" }]);
});

test("audithelmTools: an AuditHelm error returns toolError with the code, not a throw", async () => {
    const { client } = clientFor({ listClients: { body: { ok: false, error: "not_found" } } });
    const tool = audithelmTools(ENV).find(t => t.name === "audithelm_clients");
    const out = await tool.run({ audithelmClient: client }, {});

    assert.equal(out.toolError, true);
    assert.equal(out.ok, false);
    assert.equal(out.error, "not_found");
});

// Proposal fixture for the spec 58 guard: proposalId 042 names finding 42.
function proposalFixture({ status = "APPROVED", finding = "`42 (titleMissing, high_impact)`", extra = "" } = {}) {
    return [
        "# Proposal 042: Fix the missing title",
        "- **Status:** " + status,
        "- **Type:** tech-seo",
        "- **AuditHelm Finding:** " + finding,
        extra,
        "## Summary",
        "Fix it."
    ].join("\n") + "\n";
}

test("audithelm_update_finding: with proposalId, a valid APPROVED named-finding call goes through once", async () => {
    const ws = tmpWorkspace({ "proposals/042-fix-title.md": proposalFixture({}) });
    try {
        const { fetchImpl, client } = clientFor({ updateFinding: { body: { ok: true, updated: true } } });
        const tool = audithelmTools(ENV).find(t => t.name === "audithelm_update_finding");
        const out = await tool.run({ audithelmClient: client, workspaceDir: ws },
            { findingId: 42, proposalId: "042", status: "In progress", note: "pal-growth: fix in progress" });

        assert.equal(out.toolError, undefined);
        assert.equal(fetchImpl.calls.length, 1);
        assert.equal(fetchImpl.calls[0].body.findingId, "42");
        assert.equal(fetchImpl.calls[0].body.status, "In progress");
        assert.equal(fetchImpl.calls[0].body.note, "pal-growth: fix in progress");
        assert.ok(!("proposalId" in fetchImpl.calls[0].body), "proposalId must not reach the AuditHelm API");
    } finally { fs.rmSync(ws, { recursive: true, force: true }); }
});

test("audithelm_update_finding: with proposalId, a note-only call on an APPROVED proposal goes through", async () => {
    const ws = tmpWorkspace({ "proposals/042-fix-title.md": proposalFixture({}) });
    try {
        const { fetchImpl, client } = clientFor({ updateFinding: { body: { ok: true } } });
        const tool = audithelmTools(ENV).find(t => t.name === "audithelm_update_finding");
        const out = await tool.run({ audithelmClient: client, workspaceDir: ws },
            { findingId: 42, proposalId: "042", note: "pal-growth: noted" });

        assert.equal(out.toolError, undefined);
        assert.equal(fetchImpl.calls.length, 1);
        assert.equal(fetchImpl.calls[0].body.note, "pal-growth: noted");
    } finally { fs.rmSync(ws, { recursive: true, force: true }); }
});

test("audithelm_update_finding: with proposalId, every out-of-scope call is refused with no request", async () => {
    const cases = [
        { name: "missing proposal", files: {}, args: { findingId: 42, proposalId: "042", note: "x" }, match: /does not exist/ },
        { name: "not APPROVED", files: { "proposals/042-fix-title.md": proposalFixture({ status: "DRAFT" }) }, args: { findingId: 42, proposalId: "042", note: "x" }, match: /not APPROVED/ },
        { name: "finding not named", files: { "proposals/042-fix-title.md": proposalFixture({ finding: "`none`" }) }, args: { findingId: 42, proposalId: "042", note: "x" }, match: /does not name finding 42/ },
        { name: "status Resolved", files: { "proposals/042-fix-title.md": proposalFixture({}) }, args: { findingId: 42, proposalId: "042", status: "Resolved" }, match: /may only set status In progress/ },
        { name: "status Dismissed with reason", files: { "proposals/042-fix-title.md": proposalFixture({}) }, args: { findingId: 42, proposalId: "042", status: "Dismissed", dismissReason: "duplicate" }, match: /may not set dismissReason/ },
        { name: "assignee given", files: { "proposals/042-fix-title.md": proposalFixture({}) }, args: { findingId: 42, proposalId: "042", assignee: "someone", note: "x" }, match: /may not set assignee/ },
        { name: "dismissReason given with In progress", files: { "proposals/042-fix-title.md": proposalFixture({}) }, args: { findingId: 42, proposalId: "042", status: "In progress", dismissReason: "duplicate" }, match: /may not set dismissReason/ },
        { name: "malformed proposalId", files: { "proposals/042-fix-title.md": proposalFixture({}) }, args: { findingId: 42, proposalId: "42", note: "x" }, match: /3-digit proposal id/ },
        { name: "blank proposalId", files: { "proposals/042-fix-title.md": proposalFixture({}) }, args: { findingId: 42, proposalId: "", note: "x" }, match: /3-digit proposal id/ },
        { name: "blank note", files: { "proposals/042-fix-title.md": proposalFixture({}) }, args: { findingId: 42, proposalId: "042", note: "  " }, match: /blank note/ }
    ];
    for (const c of cases) {
        const ws = tmpWorkspace(c.files);
        try {
            const { fetchImpl, client } = clientFor({ updateFinding: { body: { ok: true } } });
            const tool = audithelmTools(ENV).find(t => t.name === "audithelm_update_finding");
            const out = await tool.run({ audithelmClient: client, workspaceDir: ws }, c.args);

            assert.equal(out.toolError, true, c.name + ": refused call is a toolError");
            assert.equal(out.error, "invalid_input", c.name + ": refused call is invalid_input");
            assert.match(out.message, c.match, c.name + ": error names the failed condition");
            assert.equal(fetchImpl.calls.length, 0, c.name + ": refusal makes no request");
        } finally { fs.rmSync(ws, { recursive: true, force: true }); }
    }
});

test("audithelm_update_finding: finding digits inside the reqId or part marker never count", async () => {
    // Finding 2 must not match proposal 042, whose line names finding 42 (reqId
    // titleMissing) with a (part 2/3) split marker.
    const ws = tmpWorkspace({ "proposals/042-fix-title.md": proposalFixture({ finding: "`42 (titleMissing, high_impact) (part 2/3)`" }) });
    try {
        const { fetchImpl, client } = clientFor({ updateFinding: { body: { ok: true } } });
        const tool = audithelmTools(ENV).find(t => t.name === "audithelm_update_finding");
        const out = await tool.run({ audithelmClient: client, workspaceDir: ws },
            { findingId: 2, proposalId: "042", note: "x" });

        assert.equal(out.toolError, true);
        assert.equal(out.error, "invalid_input");
        assert.match(out.message, /does not name finding 2/);
        assert.equal(fetchImpl.calls.length, 0);
    } finally { fs.rmSync(ws, { recursive: true, force: true }); }
});

test("audithelm_update_finding: fields inside tilde fences never satisfy the guard (spec 58 review)", async () => {
    // The APPROVED status and the AuditHelm Finding line sit inside a ~~~ fence,
    // so the real header Status stays DRAFT and the finding is not named.
    const fenced = [
        "# Proposal 042: Fix the missing title",
        "- **Status:** DRAFT",
        "- **Type:** tech-seo",
        "- **AuditHelm Finding:** `none`",
        "~~~",
        "- **Status:** APPROVED",
        "- **AuditHelm Finding:** `42 (titleMissing, high_impact)`",
        "~~~",
        "## Summary",
        "Fix it."
    ].join("\n") + "\n";
    const ws = tmpWorkspace({ "proposals/042-fix-title.md": fenced });
    try {
        const { fetchImpl, client } = clientFor({ updateFinding: { body: { ok: true } } });
        const tool = audithelmTools(ENV).find(t => t.name === "audithelm_update_finding");
        const out = await tool.run({ audithelmClient: client, workspaceDir: ws },
            { findingId: 42, proposalId: "042", note: "x" });

        assert.equal(out.toolError, true);
        assert.equal(out.error, "invalid_input");
        assert.match(out.message, /header cannot be read safely: .*code fence/);
        assert.equal(fetchImpl.calls.length, 0);
    } finally { fs.rmSync(ws, { recursive: true, force: true }); }
});

test("audithelm_update_finding: finding ids compare exactly above MAX_SAFE_INTEGER (spec 58 review)", async () => {
    const big = "9007199254740993"; // Number.MAX_SAFE_INTEGER + 2: Number() loses the last digit
    const ws = tmpWorkspace({ "proposals/042-fix-title.md": proposalFixture({ finding: "`" + big + " (titleMissing, high_impact)`" }) });
    try {
        const { fetchImpl, client } = clientFor({ updateFinding: { body: { ok: true } } });
        const tool = audithelmTools(ENV).find(t => t.name === "audithelm_update_finding");

        // The exact id matches when passed as its decimal string.
        const hit = await tool.run({ audithelmClient: client, workspaceDir: ws },
            { findingId: big, proposalId: "042", note: "x" });
        assert.equal(hit.toolError, undefined);
        assert.equal(fetchImpl.calls.length, 1);

        // One less (which Number() would round to the same value) must not match.
        const miss = await tool.run({ audithelmClient: client, workspaceDir: ws },
            { findingId: "9007199254740992", proposalId: "042", note: "x" });
        assert.equal(miss.toolError, true);
        assert.equal(miss.error, "invalid_input");
        assert.match(miss.message, /does not name finding 9007199254740992/);
        assert.equal(fetchImpl.calls.length, 1);
    } finally { fs.rmSync(ws, { recursive: true, force: true }); }
});

test("audithelm_update_finding: a symlinked proposal escaping the workspace is refused before reading (spec 58 review)", async () => {
    const ws = tmpWorkspace({});
    const outside = tmpWorkspace({ "042-fix-title.md": proposalFixture({}) });
    try {
        fs.mkdirSync(path.join(ws, "proposals"), { recursive: true });
        fs.symlinkSync(path.join(outside, "042-fix-title.md"), path.join(ws, "proposals", "042-fix-title.md"));
        const { fetchImpl, client } = clientFor({ updateFinding: { body: { ok: true } } });
        const tool = audithelmTools(ENV).find(t => t.name === "audithelm_update_finding");
        const out = await tool.run({ audithelmClient: client, workspaceDir: ws },
            { findingId: 42, proposalId: "042", note: "x" });

        assert.equal(out.toolError, true);
        assert.equal(out.error, "invalid_input");
        assert.match(out.message, /escapes the workspace/);
        assert.equal(fetchImpl.calls.length, 0);
    } finally {
        fs.rmSync(ws, { recursive: true, force: true });
        fs.rmSync(outside, { recursive: true, force: true });
    }
});

test("audithelm_update_finding: without proposalId the call is refused with zero fetch calls (spec 60)", async () => {
    const { fetchImpl, client } = clientFor({ updateFinding: { body: { ok: true, updated: true } } });
    const tool = audithelmTools(ENV).find(t => t.name === "audithelm_update_finding");
    const out = await tool.run({ audithelmClient: client }, { findingId: 9, status: "Resolved", assignee: "someone" });

    assert.equal(out.toolError, true);
    assert.equal(out.error, "invalid_input");
    assert.match(out.message, /proposalId/);
    assert.equal(fetchImpl.calls.length, 0);
});

test("CLI update-finding without --proposal still works (owner tool, spec 60)", async () => {
    const ws = tmpWorkspace({});
    try {
        const fetchImpl = fakeFetch({ updateFinding: { body: { ok: true, updated: true } } });
        const r = await cli(["update-finding", "9", "--dir", ws, "--status", "Resolved", "--assignee", "someone", "--json"],
            { env: ENV, fetchImpl, ...ENV_ONLY });

        assert.equal(r.code, 0, r.stderr);
        assert.equal(fetchImpl.calls.length, 1);
        assert.equal(fetchImpl.calls[0].body.findingId, "9");
        assert.equal(fetchImpl.calls[0].body.status, "Resolved");
        assert.equal(fetchImpl.calls[0].body.assignee, "someone");
        assert.ok(!("proposalId" in fetchImpl.calls[0].body), "proposalId must not reach the AuditHelm API");
    } finally { fs.rmSync(ws, { recursive: true, force: true }); }
});

test("audithelmTools: a local validation failure is also a toolError, with no request", async () => {
    // spec 60: the update_finding MCP path now refuses before local status validation, so this
    // test uses another tool whose local validation is still reached through the MCP wrapper.
    const { fetchImpl, client } = clientFor({});
    const tool = audithelmTools(ENV).find(t => t.name === "audithelm_keyword_metrics");
    const out = await tool.run({ audithelmClient: client }, { clientId: 7, keywords: [] });

    assert.equal(out.toolError, true);
    assert.equal(out.error, "invalid_input");
    assert.match(out.message, /keyword/);
    assert.equal(fetchImpl.calls.length, 0);
});

test("CLI update-finding rejects an unknown status locally, with no request (spec 60)", async () => {
    const ws = tmpWorkspace({});
    try {
        const fetchImpl = fakeFetch({});
        const r = await cli(["update-finding", "2", "--dir", ws, "--status", "Bogus", "--json"],
            { env: ENV, fetchImpl, ...ENV_ONLY });

        assert.notEqual(r.code, 0);
        assert.match(r.stdout + r.stderr, /status must be one of/);
        assert.equal(fetchImpl.calls.length, 0);
    } finally { fs.rmSync(ws, { recursive: true, force: true }); }
});

test("audithelmTools: keyword_metrics passes its args and a spend-cap error becomes toolError with the hint", async () => {
    const { fetchImpl, client } = clientFor({ getKeywordMetrics: { body: METRICS } });
    const tool = audithelmTools(ENV).find(t => t.name === "audithelm_keyword_metrics");
    const out = await tool.run({ audithelmClient: client }, { clientId: 7, keywords: ["garage shelving"], location: "Utah" });
    assert.equal(out.ok, true);
    assert.deepEqual(fetchImpl.calls[0].body.keywords, ["garage shelving"]);
    assert.equal(fetchImpl.calls[0].body.location, "Utah");

    const capped = clientFor({ getKeywordMetrics: { body: { ok: false, error: "spend_cap_client" } } });
    const fail = await tool.run({ audithelmClient: capped.client }, { clientId: 7, keywords: ["garage shelving"] });
    assert.equal(fail.toolError, true);
    assert.equal(fail.error, "spend_cap_client");
    assert.match(fail.message, /keywordMetricsMonthlyCapUsd/);
});

test("audithelmTools: the keyword_metrics input shape caps keywords at 1-1000 of max 80 characters", () => {
    const tool = audithelmTools(ENV).find(t => t.name === "audithelm_keyword_metrics");
    const shape = tool.inputShape.keywords;
    assert.equal(shape.safeParse(Array.from({ length: 1000 }, (_, i) => "kw " + i)).success, true);
    assert.equal(shape.safeParse(Array.from({ length: 1001 }, (_, i) => "kw " + i)).success, false);
    assert.equal(shape.safeParse([]).success, false);
    assert.equal(shape.safeParse(["x".repeat(80)]).success, true);
    assert.equal(shape.safeParse(["x".repeat(81)]).success, false);
});

test("audithelmTools: keyword_ideas passes its args and a spend-cap error becomes toolError with the hint", async () => {
    const { fetchImpl, client } = clientFor({ getKeywordIdeas: { body: IDEAS } });
    const tool = audithelmTools(ENV).find(t => t.name === "audithelm_keyword_ideas");
    const out = await tool.run({ audithelmClient: client }, { clientId: 7, mode: "seeds", seeds: ["garage shelving"], limit: 50 });
    assert.equal(out.ok, true);
    assert.equal(fetchImpl.calls[0].body.mode, "seeds");
    assert.deepEqual(fetchImpl.calls[0].body.seeds, ["garage shelving"]);
    assert.equal(fetchImpl.calls[0].body.limit, 50);

    await tool.run({ audithelmClient: client }, { clientId: 7, mode: "site" });
    assert.equal(fetchImpl.calls[1].body.limit, 50, "MCP default limit is 50 when none is given");
    await tool.run({ audithelmClient: client }, { clientId: 7, mode: "site", limit: 300 });
    assert.equal(fetchImpl.calls[2].body.limit, 300);

    const capped = clientFor({ getKeywordIdeas: { body: { ok: false, error: "spend_cap_client" } } });
    const fail = await tool.run({ audithelmClient: capped.client }, { clientId: 7, mode: "seeds", seeds: ["garage shelving"] });
    assert.equal(fail.toolError, true);
    assert.equal(fail.error, "spend_cap_client");
    assert.match(fail.message, /keyword spend cap/);
});

test("audithelmTools: the keyword_ideas input shape enforces its modes and limits", () => {
    const tool = audithelmTools(ENV).find(t => t.name === "audithelm_keyword_ideas");
    const shape = tool.inputShape;
    assert.equal(shape.mode.safeParse("seeds").success, true);
    assert.equal(shape.mode.safeParse("bogus").success, false);
    assert.equal(shape.seeds.safeParse(Array.from({ length: 20 }, (_, i) => "seed " + i)).success, true);
    assert.equal(shape.seeds.safeParse(Array.from({ length: 21 }, (_, i) => "seed " + i)).success, false);
    assert.equal(shape.seeds.safeParse([]).success, false);
    assert.equal(shape.seeds.safeParse(["x".repeat(80)]).success, true);
    assert.equal(shape.seeds.safeParse(["x".repeat(81)]).success, false);
    assert.equal(shape.limit.safeParse(1000).success, true);
    assert.equal(shape.limit.safeParse(1001).success, false);
    assert.equal(shape.limit.safeParse(0).success, false);
    assert.equal(shape.minVolume.safeParse(0).success, true);
    assert.equal(shape.minVolume.safeParse(-1).success, false);
});

test("MCP server: audithelm_* tools are listed only when AuditHelm is configured", async () => {
    const { Client } = require("@modelcontextprotocol/sdk/client/index.js");
    const { InMemoryTransport } = require("@modelcontextprotocol/sdk/inMemory.js");
    const { createServer } = require("../src/mcp/server");
    const { tmpWorkspace } = require("./helpers");
    const fs = require("fs");
    async function listed(env) {
        const ws = tmpWorkspace();
        const server = createServer(async () => { throw new Error("context must stay lazy"); }, ws, { env, audithelmOptions: ENV_ONLY });
        const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
        const client = new Client({ name: "audithelm-listing-test", version: "1" });
        await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
        const names = (await client.listTools()).tools.map(tool => tool.name);
        await client.close();
        fs.rmSync(ws, { recursive: true, force: true });
        return names.filter(name => name.startsWith("audithelm_"));
    }
    assert.deepStrictEqual(await listed({}), []);
    const configured = await listed({ AUDITHELM_CP_USER: "user", AUDITHELM_CP_PASS: "pass", AUDITHELM_API_KEY: "ahk_test" });
    assert.equal(configured.length, 24);
});

test("call: bad_request and server_error keep their own code and hint, not invalid_api_key", async () => {
    for (const code of ["bad_request", "server_error"]) {
        const { client } = clientFor({ listClients: { body: { ok: false, error: code, message: "request body is empty" } } });
        await assert.rejects(client.clients(), e => {
            assert.equal(e.code, code);
            assert.match(e.message, new RegExp("\\(" + code + "\\)"));
            assert.match(e.message, /Detail: request body is empty/);
            assert.doesNotMatch(e.message, /invalid_api_key/);
            return true;
        });
    }
});

// ---------------------------------------------------------------- playbook tools (spec 48)

test("audithelmReports: calls listReports with the clientId and returns the list", async () => {
    const body = { ok: true, clientId: 7, count: 1, reports: [{ reportId: 9, clientId: 7, period: "2026-11", status: "released", revision: 2, checkId: 3, approvedAt: "2026-12-01", releasedAt: "2026-12-02" }] };
    const { fetchImpl, client } = clientFor({ listReports: { body } });
    const res = await client.reports(7);
    assert.equal(fetchImpl.calls[0].body.action, "listReports");
    assert.equal(fetchImpl.calls[0].body.clientId, "7");
    assert.deepEqual(res, body);
});

test("audithelm_search_console: window passes through, devices/countries/appearance and brandSplit print", async () => {
    const ws = tmpWorkspace();
    credentials.writeLink(ws, { clientId: 7, host: "acme.test" });
    const win = { period: { start: "2026-11-01", end: "2026-11-28" }, clicks: "10", impressions: "100", position: "9.5",
        devices: [{ label: "MOBILE", clicks: "6", impressions: "60" }],
        countries: [{ label: "USA", clicks: "8", impressions: "80" }],
        searchAppearance: [{ label: "TRANSLATED_RESULT", clicks: "1", impressions: "5" }],
        brandSplit: { branded: { clicks: "2", impressions: "20" }, nonBranded: { clicks: "8", impressions: "80" } }, brandSplitNote: "" };
    const body = { ok: true, clientId: 7, searchConsole: Object.assign({}, win, { periodStart: "2026-11-01", periodEnd: "2026-11-28" }), period: { start: "2026-11-01", end: "2026-11-28", property: "sc-domain:acme.test" }, windows: { latest: win, prior: null, yoy: null } };
    try {
        const fetchImpl = fakeFetch({ getSearchConsole: { body } });
        const r = await cli(["search-console", "--window", "all", "--dir", ws], { env: ENV, fetchImpl, ...ENV_ONLY });
        assert.equal(r.code, 0, r.stderr);
        assert.equal(fetchImpl.calls[0].body.action, "getSearchConsole");
        assert.equal(fetchImpl.calls[0].body.window, "all");
        assert.match(r.stdout, /devices \(1\):\n\s+MOBILE \(6 clicks, 60 imp\)/);
        assert.match(r.stdout, /countries \(1\):/);
        assert.match(r.stdout, /window prior: none/);
        assert.match(r.stdout, /brandSplit branded 2\/20, nonBranded 8\/80/);
    } finally { fs.rmSync(ws, { recursive: true, force: true }); }
});

test("audithelm_gsc_daily: start/end and paging reach getSearchConsoleDaily", async () => {
    const body = { ok: true, clientId: 7, period: { start: "2026-11-01", end: "2026-11-02", property: "sc-domain:acme.test" }, rows: [{ date: "2026-11-01", clicks: 3, impressions: 40, ctr: "0.075", position: "8.2" }], total: 1, truncated: false };
    const { fetchImpl, client } = clientFor({ getSearchConsoleDaily: { body } });
    const res = await client.gscDaily(7, { start: "2026-11-01", end: "2026-11-02", offset: 0, limit: 10 });
    assert.equal(fetchImpl.calls[0].body.action, "getSearchConsoleDaily");
    assert.equal(fetchImpl.calls[0].body.start, "2026-11-01");
    assert.equal(fetchImpl.calls[0].body.limit, 10);
    assert.deepEqual(res.rows, body.rows);
    await expectCode(client.gscDaily(7, { start: "bad", end: "2026-11-02" }), "invalid_input");
});

test("audithelm_index_status: returns sitemaps and inspections, empty lists are not an error", async () => {
    const body = { ok: true, clientId: 7, sitemaps: [{ path: "https://acme.test/sitemap.xml", type: "sitemapIndex" }], inspections: [{ url: "https://acme.test/", verdict: "PASS", coverageState: "Submitted and indexed" }], total: 1, truncated: false };
    const { fetchImpl, client } = clientFor({ getIndexStatus: { body } });
    const res = await client.indexStatus(7, {});
    assert.equal(fetchImpl.calls[0].body.action, "getIndexStatus");
    assert.equal(res.inspections[0].verdict, "PASS");
    const empty = clientFor({ getIndexStatus: { body: { ok: true, clientId: 7, sitemaps: [], inspections: [], total: 0 } } });
    assert.equal((await empty.client.indexStatus(7, {})).total, 0);
});

test("audithelm_ai_visibility: month passes through and a null run is returned as-is", async () => {
    const body = { ok: true, clientId: 7, run: { runId: 1, month: "2026-11", status: "complete", engines: [{ engine: "chat_gpt" }], results: [{ engine: "chat_gpt", keyword: "seo tools", brandCited: true, citedUrl: "https://acme.test/" }], total: 1, truncated: false } };
    const { fetchImpl, client } = clientFor({ getAiVisibility: { body } });
    const res = await client.aiVisibility(7, { month: "2026-11" });
    assert.equal(fetchImpl.calls[0].body.action, "getAiVisibility");
    assert.equal(fetchImpl.calls[0].body.month, "2026-11");
    assert.equal(res.run.month, "2026-11");
    const none = clientFor({ getAiVisibility: { body: { ok: true, clientId: 7, run: null } } });
    assert.equal((await none.client.aiVisibility(7, {})).run, null);
    await expectCode(client.aiVisibility(7, { month: "2026/11" }), "invalid_input");
});

test("audithelm_backlinks: mode/limit/refresh reach getBacklinks, bad mode refused locally", async () => {
    const body = { ok: true, clientId: 7, mode: "new", total: 1, truncated: false, anchorMix: { branded: 0, url: 1, generic: 0, exact: 0, other: 0 }, cost: 0.024, fromCache: false, rows: [{ urlFrom: "https://blog.test/post", urlTo: "https://acme.test/", anchor: "acme.test", dofollow: true }] };
    const { fetchImpl, client } = clientFor({ getBacklinks: { body } });
    const res = await client.backlinks(7, { mode: "new", limit: 10, refresh: true });
    assert.equal(fetchImpl.calls[0].body.action, "getBacklinks");
    assert.equal(fetchImpl.calls[0].body.mode, "new");
    assert.equal(fetchImpl.calls[0].body.limit, 10);
    assert.equal(fetchImpl.calls[0].body.refresh, true);
    assert.equal(res.rows[0].anchor, "acme.test");
    await expectCode(client.backlinks(7, { mode: "bogus" }), "bad_request");
});

test("audithelm_dataforseo CLI: prints referring domains, competitors, SERP observations and maps", async () => {
    const ws = tmpWorkspace();
    credentials.writeLink(ws, { clientId: 7, host: "acme.test" });
    const body = { ok: true, clientId: 7, dataForSeo: {
        period: "2026-11", checkId: 3, completedAt: "2026-11-30 10:00",
        backlinks: { backlinks: 10, referringDomains: 4, newReferringDomains: 1, lostReferringDomains: 0, rank: 12 },
        pageSpeed: [],
        referringDomains: [{ domain: "blog.test", rank: 20, backlinks: 5, firstSeen: "2026-01-01", lastSeen: null, lostDate: null, spamScore: null }],
        competitors: [{ domain: "rival.test", rank: 30, intersections: 12, etv: 900, avgPosition: 12.5, keyword: "seo tools", url: "https://rival.test/", searchVolume: 1000, fetchedAt: "2026-11-30" }],
        serpObservations: [{ rank: 1, keyword: "seo tools", status: "complete", aiOverviewState: "present", itemTypes: ["organic"] }],
        maps: [{ keyword: "seo consultant", rank: 3, position: 3, gbpName: null, rating: null, reviewCount: null }] } };
    try {
        const r = await cli(["dataforseo", "--dir", ws], { env: ENV, fetchImpl: fakeFetch({ getDataForSeo: { body } }), ...ENV_ONLY });
        assert.equal(r.code, 0, r.stderr);
        assert.match(r.stdout, /Referring domains \(1\):\n\s+blog\.test rank 20/);
        assert.match(r.stdout, /Competitors \(1\):/);
        assert.match(r.stdout, /SERP observations \(1\):/);
        assert.match(r.stdout, /Maps \(1\):/);
    } finally { fs.rmSync(ws, { recursive: true, force: true }); }
});

test("audithelmTools: playbook tools pass args and surface paid wording for backlinks", async () => {
    const { client } = clientFor({
        listReports: { body: { ok: true, clientId: 7, count: 0, reports: [] } },
        getSearchConsoleDaily: { body: { ok: true, rows: [], total: 0 } },
        getBacklinks: { body: { ok: true, rows: [] } }
    });
    const tools = audithelmTools(ENV);
    const reports = tools.find(t => t.name === "audithelm_reports");
    assert.equal((await reports.run({ audithelmClient: client }, { clientId: 7 })).ok, true);
    const daily = tools.find(t => t.name === "audithelm_gsc_daily");
    assert.equal((await daily.run({ audithelmClient: client }, { clientId: 7, start: "2026-11-01", end: "2026-11-02" })).ok, true);
    const back = tools.find(t => t.name === "audithelm_backlinks");
    assert.match(back.description, /Paid/);
    assert.equal(back.annotations.idempotentHint, false);
    assert.equal((await back.run({ audithelmClient: client }, { clientId: 7, mode: "lost" })).ok, true);
});

test("CLI update-finding: inline --note=--proposal=042 is a literal note; blank guarded values refused in any order (spec 58 re-review)", async () => {
    const ws = tmpWorkspace({ "proposals/042-fix-title.md": proposalFixture({}) });
    try {
        const fetchImpl = fakeFetch({ updateFinding: { body: { ok: true } } });

        // An explicit inline value is the value: the unguarded call keeps working.
        const inline = await cli(["update-finding", "42", "--dir", ws, "--note=--proposal=042", "--json"],
            { env: ENV, fetchImpl, ...ENV_ONLY });
        assert.equal(inline.code, 0, inline.stderr);
        assert.equal(fetchImpl.calls.length, 1);
        assert.equal(fetchImpl.calls[0].body.note, "--proposal=042");

        // A blank --note= before --proposal is refused with no request,
        // the same as the reverse order.
        const blankFirst = await cli(["update-finding", "42", "--dir", ws, "--note=", "--proposal", "042"],
            { env: ENV, fetchImpl, ...ENV_ONLY });
        assert.equal(blankFirst.code, 2);
        assert.match(blankFirst.stderr, /non-empty value/);
        const blankLast = await cli(["update-finding", "42", "--dir", ws, "--proposal", "042", "--note="],
            { env: ENV, fetchImpl, ...ENV_ONLY });
        assert.equal(blankLast.code, 2);
        assert.match(blankLast.stderr, /non-empty value/);
        assert.equal(fetchImpl.calls.length, 1);
    } finally { fs.rmSync(ws, { recursive: true, force: true }); }
});
