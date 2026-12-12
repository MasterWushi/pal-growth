"use strict";
// Spec 55: calculated noise band (src/core/measureBand.js), the
// growth_measure_band MCP tool, and `pal-growth proposals band`. The AuditHelm
// call is mocked the same way test/audithelm.test.js mocks fetch (route by
// action in the JSON body); no network.
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const { measureBand, weeklySums, bandWindow, siteDailyForBand, BAND_NOTE } = require("../src/core/measureBand");
const { createClient, audithelmConfig } = require("../src/core/audithelm");
const { GROWTH_TOOLS } = require("../src/mcp/growthTools");
const { run: proposalsRun } = require("../src/cli/proposalsCommand");
const { tmpWorkspace } = require("./helpers");

const ENV = { AUDITHELM_CP_USER: "user", AUDITHELM_CP_PASS: "pass", AUDITHELM_API_KEY: "ahk_test" };
const PUBLISHED = "2026-08-03";
const DAY_MS = 86400000;

function fmt(ms) {
    const d = new Date(ms);
    return d.getUTCFullYear() + "-" + String(d.getUTCMonth() + 1).padStart(2, "0") + "-" + String(d.getUTCDate()).padStart(2, "0");
}

// Daily rows summing to the given weekly totals, oldest first, ending the day
// before PUBLISHED. Each week's clicks are spread evenly over its 7 days.
function dailyRows(weeklyTotals) {
    const endMs = Date.UTC(2026, 7, 3) - DAY_MS;
    const rows = [];
    const startMs = endMs - (weeklyTotals.length * 7 - 1) * DAY_MS;
    weeklyTotals.forEach((total, w) => {
        for (let d = 0; d < 7; d++) {
            rows.push({
                date: fmt(startMs + (w * 7 + d) * DAY_MS),
                clicks: total / 7,
                impressions: total * 10,
                ctr: "0.1",
                position: "5"
            });
        }
    });
    return rows;
}

const FLAT12 = dailyRows(Array(12).fill(70));           // cv 0 -> count floor wins
const NOISY12 = dailyRows([10, 30, 10, 30, 10, 30, 10, 30, 10, 30, 10, 30]); // cv 0.5 -> relative band wins

function close(actual, expected) {
    assert.ok(Math.abs(actual - expected) < 1e-9, "expected " + expected + ", got " + actual);
}

function fakeFetch(body) {
    const calls = [];
    const fetchImpl = async (url, init) => {
        const parsed = JSON.parse(init.body);
        calls.push({ url, init, body: parsed });
        return { status: 200, text: async () => JSON.stringify(body) };
    };
    fetchImpl.calls = calls;
    return fetchImpl;
}

function gscDailyBody(rows) {
    return { ok: true, clientId: 7, period: { start: rows[0].date, end: rows[rows.length - 1].date, property: "sc-domain:x" }, rows, total: rows.length, truncated: false };
}

async function cliBand(argv, options) {
    const out = [], err = [];
    const write = { out: process.stdout.write, err: process.stderr.write };
    process.stdout.write = chunk => { out.push(String(chunk)); return true; };
    process.stderr.write = chunk => { err.push(String(chunk)); return true; };
    let code;
    try { code = await proposalsRun(argv, options); } finally {
        process.stdout.write = write.out;
        process.stderr.write = write.err;
    }
    return { code, stdout: out.join(""), stderr: err.join("") };
}

function cliOptions(dir, rows) {
    const fetchImpl = fakeFetch(gscDailyBody(rows));
    const client = createClient({ config: audithelmConfig(ENV), fetchImpl });
    return {
        fetchImpl,
        // Inject the client so the CLI never builds one from machine config
        // (env/keychain/palsync login) and reaches the real network.
        options: { env: ENV, cwd: dir || process.cwd(), audithelmClient: client },
        client
    };
}

// ---------------------------------------------------------------- core band

test("flat site data: count floor wins (2*sqrt(before))", () => {
    const r = measureBand({ before: 100, after: 100, beforeDays: 28, afterDays: 28, forecastDirection: "up", siteDaily: FLAT12 });
    close(r.cv, 0);
    close(r.band, 20); // 2 * sqrt(100), relative band is 0
    close(r.change, 0);
    assert.equal(r.weeks, 12);
    assert.equal(r.verdict, "neutral");
    assert.equal(r.reason, null);
    assert.match(r.note, /site-wide daily/);
    assert.match(r.note, /count floor/);
    assert.match(r.note, /not page daily data/);
    assert.equal(r.note, BAND_NOTE);
    assert.deepEqual(r.defaults, { k: 2, weeks: 12, minVolume: 30, minWeeks: 4 });
});

test("noisy site data: relative band wins (k * cv * before)", () => {
    const r = measureBand({ before: 100, after: 100, beforeDays: 28, afterDays: 28, forecastDirection: "up", siteDaily: NOISY12 });
    close(r.cv, 0.5);
    close(r.band, 100); // 2 * 0.5 * 100, beats the floor of 20
    assert.equal(r.verdict, "neutral");
});

test("each verdict: win and loss in both directions, neutral at the band edge", () => {
    const base = { beforeDays: 28, afterDays: 28, siteDaily: FLAT12 }; // band 20 at before=100
    assert.equal(measureBand(Object.assign({}, base, { before: 100, after: 135, forecastDirection: "up" })).verdict, "win");
    assert.equal(measureBand(Object.assign({}, base, { before: 100, after: 60, forecastDirection: "up" })).verdict, "loss");
    assert.equal(measureBand(Object.assign({}, base, { before: 100, after: 60, forecastDirection: "down" })).verdict, "win");
    assert.equal(measureBand(Object.assign({}, base, { before: 100, after: 135, forecastDirection: "down" })).verdict, "loss");
    assert.equal(measureBand(Object.assign({}, base, { before: 100, after: 120, forecastDirection: "up" })).verdict, "neutral"); // |change| == band
    assert.equal(measureBand(Object.assign({}, base, { before: 100, after: 121, forecastDirection: "up" })).verdict, "win");
});

test("unknown direction: increase is win, decrease is loss", () => {
    const base = { beforeDays: 28, afterDays: 28, siteDaily: FLAT12, forecastDirection: "unknown" };
    assert.equal(measureBand(Object.assign({}, base, { before: 100, after: 140 })).verdict, "win");
    assert.equal(measureBand(Object.assign({}, base, { before: 100, after: 50 })).verdict, "loss");
    assert.equal(measureBand(Object.assign({}, base, { before: 100, after: 110 })).verdict, "neutral");
});

test("low volume: both values below minVolume is inconclusive", () => {
    const r = measureBand({ before: 10, after: 40, beforeDays: 28, afterDays: 28, forecastDirection: "up", siteDaily: FLAT12 });
    assert.notEqual(r.verdict, "inconclusive: low volume"); // after >= 30, proceeds
    const low = measureBand({ before: 10, after: 29, beforeDays: 28, afterDays: 28, forecastDirection: "up", siteDaily: FLAT12 });
    assert.equal(low.verdict, "inconclusive: low volume");
    assert.equal(low.reason, "low volume");
    // Leads default: minVolume 3.
    const leads = measureBand({ before: 1, after: 2, beforeDays: 28, afterDays: 28, forecastDirection: "up", siteDaily: FLAT12, options: { minVolume: 3 } });
    assert.equal(leads.verdict, "inconclusive: low volume");
    const leadsOk = measureBand({ before: 2, after: 9, beforeDays: 28, afterDays: 28, forecastDirection: "up", siteDaily: FLAT12, options: { minVolume: 3 } });
    assert.notEqual(leadsOk.verdict, "inconclusive: low volume");
});

test("unequal day counts: after is scaled to beforeDays", () => {
    // 100 clicks in 14 days scales to 200 in 28 days; flat band is 20.
    const r = measureBand({ before: 100, after: 100, beforeDays: 28, afterDays: 14, forecastDirection: "up", siteDaily: FLAT12 });
    close(r.change, 100);
    assert.equal(r.verdict, "win");
    const down = measureBand({ before: 100, after: 40, beforeDays: 14, afterDays: 28, forecastDirection: "up", siteDaily: FLAT12 });
    close(down.change, -80); // 40 * (14/28) - 100
    assert.equal(down.verdict, "loss");
});

test("fewer than 4 full weeks returns inconclusive: not enough daily data", () => {
    const three = dailyRows([70, 80, 60]);
    const r = measureBand({ before: 100, after: 200, beforeDays: 28, afterDays: 28, forecastDirection: "up", siteDaily: three });
    assert.equal(r.verdict, "inconclusive: not enough daily data");
    assert.equal(r.reason, "not enough daily data");
    assert.equal(r.weeks, 3);
    close(r.change, 100);
    const empty = measureBand({ before: 100, after: 200, beforeDays: 28, afterDays: 28, forecastDirection: "up", siteDaily: [] });
    assert.equal(empty.verdict, "inconclusive: not enough daily data");
    assert.equal(empty.cv, null);
    // 27 rows = 3 full weeks + 6 stray days: still fewer than 4 full weeks.
    const partial = measureBand({ before: 100, after: 200, beforeDays: 28, afterDays: 28, forecastDirection: "up", siteDaily: dailyRows([70, 70, 70, 70]).slice(0, 27) });
    assert.equal(partial.verdict, "inconclusive: not enough daily data");
    // Exactly 4 full weeks proceeds.
    const four = measureBand({ before: 100, after: 100, beforeDays: 28, afterDays: 28, forecastDirection: "up", siteDaily: dailyRows([70, 70, 70, 70]) });
    assert.equal(four.weeks, 4);
    assert.equal(four.verdict, "neutral");
});

test("weekly sums drop incomplete weeks and use only the most recent 12", () => {
    assert.deepEqual(weeklySums(FLAT12), Array(12).fill(70));
    // A missing day drops its whole week.
    const holed = FLAT12.filter((row, i) => i !== 10);
    assert.equal(weeklySums(holed).length, 11);
    // 20 weeks supplied: the oldest 8 are trimmed (default window 12).
    const twenty = dailyRows(Array(8).fill(7).concat(Array(12).fill(70)));
    const r = measureBand({ before: 100, after: 100, beforeDays: 28, afterDays: 28, forecastDirection: "up", siteDaily: twenty });
    assert.equal(r.weeks, 12);
    close(r.cv, 0);
});

test("weekly blocks anchor at the requested window start, not the earliest row", () => {
    // Drop the first day of FLAT12 but anchor at the window start: only week 0
    // is incomplete (11 full weeks remain). Anchored at the earliest surviving
    // row instead, every later day would shift one block early and break all.
    const anchor = bandWindow(PUBLISHED).start;
    const shifted = FLAT12.slice(1);
    assert.equal(weeklySums(shifted, anchor).length, 11);
    // Rows before the anchor are ignored entirely.
    const pre = [{ date: "2026-05-04", clicks: 999 }].concat(dailyRows([70, 70]));
    // dailyRows ends 2026-08-02 (2 weeks back from 08-03); anchor at its start.
    const twoWeekStart = bandWindow(PUBLISHED, 2).start;
    assert.deepEqual(weeklySums(pre, twoWeekStart), [70, 70]);
    // measureBand anchors itself from published + options.weeks.
    const r = measureBand({ before: 100, after: 100, beforeDays: 28, afterDays: 28, forecastDirection: "up", published: PUBLISHED, siteDaily: shifted });
    assert.equal(r.weeks, 11);
    close(r.cv, 0);
});

test("null, invalid, and negative clicks count as missing days; explicit 0 counts", () => {
    const withDay = mutate => FLAT12.map((row, i) => i === 3 ? mutate(Object.assign({}, row)) : row);
    // null / invalid / negative: that week's block is dropped (11 remain).
    assert.equal(weeklySums(withDay(r => { r.clicks = null; return r; })).length, 11);
    assert.equal(weeklySums(withDay(r => { r.clicks = "many"; return r; })).length, 11);
    assert.equal(weeklySums(withDay(r => { r.clicks = -5; return r; })).length, 11);
    // Explicit 0 is a real day: the week still counts (sum 60).
    const zeroed = weeklySums(withDay(r => { r.clicks = 0; return r; }));
    assert.equal(zeroed.length, 12);
    assert.equal(zeroed[0], 60);
    // Repeated date: last row wins; an invalid last row deletes the date.
    const dup = FLAT12.concat([{ date: FLAT12[3].date, clicks: 20 }]);
    assert.equal(weeklySums(dup)[0], 80); // 70 - 10 + 20
    const dupBad = FLAT12.concat([{ date: FLAT12[3].date, clicks: null }]);
    assert.equal(weeklySums(dupBad).length, 11);
});

test("low volume compares scaled values (after scaled to beforeDays)", () => {
    // Raw after (29 in 56 days) is below 30, but scaled to 28 days it is 14.5:
    // both scaled values under 30 -> inconclusive. The converse: raw after 40
    // in 56 days also scales to 20 -> still low volume, even though raw >= 30.
    const scaled = measureBand({ before: 10, after: 40, beforeDays: 28, afterDays: 56, forecastDirection: "up", siteDaily: FLAT12 });
    assert.equal(scaled.verdict, "inconclusive: low volume");
    // Raw after 20 in 14 days scales to 40 in 28 days: above 30 -> proceeds.
    const proceeds = measureBand({ before: 10, after: 20, beforeDays: 28, afterDays: 14, forecastDirection: "up", siteDaily: FLAT12 });
    assert.notEqual(proceeds.verdict, "inconclusive: low volume");
});


test("defaults can be changed through options and are echoed back", () => {
    const r = measureBand({ before: 100, after: 100, beforeDays: 28, afterDays: 28, forecastDirection: "up", siteDaily: NOISY12, options: { k: 1, minVolume: 3 } });
    assert.deepEqual(r.defaults, { k: 1, weeks: 12, minVolume: 3, minWeeks: 4 });
    close(r.band, 50); // 1 * 0.5 * 100 beats the floor of 20
});

test("invalid inputs throw", () => {
    assert.throws(() => measureBand({ before: -1, after: 0, beforeDays: 28, afterDays: 28, forecastDirection: "up", siteDaily: FLAT12 }), TypeError);
    assert.throws(() => measureBand({ before: 0, after: 0, beforeDays: 0, afterDays: 28, forecastDirection: "up", siteDaily: FLAT12 }), TypeError);
    assert.throws(() => measureBand({ before: 0, after: 0, beforeDays: 28, afterDays: 28, forecastDirection: "sideways", siteDaily: FLAT12 }), TypeError);
    assert.throws(() => measureBand({ before: 100, after: 100, beforeDays: 28, afterDays: 28, forecastDirection: "up", siteDaily: FLAT12, options: { k: 0 } }), TypeError);
});

test("bandWindow is the 12 weeks ending the day before published", () => {
    assert.deepEqual(bandWindow(PUBLISHED), { start: "2026-05-11", end: "2026-08-02" });
    assert.deepEqual(bandWindow(PUBLISHED, 4), { start: "2026-07-06", end: "2026-08-02" });
    assert.throws(() => bandWindow("2026-13-01"), TypeError);
    assert.throws(() => bandWindow("not-a-date"), TypeError);
});

// ------------------------------------------------------------- AuditHelm fetch

test("siteDailyForBand pages through truncated results", async () => {
    const calls = [];
    const client = {
        async gscDaily(clientId, params) {
            calls.push({ clientId, params });
            if (params.offset === 0) return { rows: dailyRows([70]), total: 14, truncated: true };
            return { rows: dailyRows([70]), total: 14, truncated: false };
        }
    };
    const got = await siteDailyForBand(client, 7, PUBLISHED);
    assert.equal(got.rows.length, 14);
    assert.deepEqual({ start: got.start, end: got.end }, { start: "2026-05-11", end: "2026-08-02" });
    assert.equal(calls[0].params.start, "2026-05-11");
    assert.equal(calls[0].params.end, "2026-08-02");
    assert.equal(calls[1].params.offset, 7);
});

// ------------------------------------------------------------------ MCP tool

const bandTool = GROWTH_TOOLS.find(t => t.name === "growth_measure_band");

test("growth_measure_band reads gsc_daily for the weeks before published and returns the verdict", async () => {
    assert.ok(bandTool, "growth_measure_band is registered");
    const dir = tmpWorkspace({ ".palsync/audithelm.json": JSON.stringify({ clientId: 7, host: "example.com" }) });
    try {
        const { client } = cliOptions(dir, FLAT12);
        const res = await bandTool.run({ workspaceDir: dir, audithelmClient: client }, {
            before: 100, after: 140, beforeDays: 28, afterDays: 28,
            forecastDirection: "up", published: PUBLISHED
        });
        const parsed = JSON.parse(res.message);
        assert.equal(parsed.verdict, "win");
        close(parsed.band, 20);
        close(parsed.change, 40);
        assert.equal(parsed.published, PUBLISHED);
        assert.equal(parsed.clientId, 7);
        assert.match(parsed.note, /not page daily data/);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("growth_measure_band is read-only with openWorldHint true, and accepts validated overrides", async () => {
    assert.equal(bandTool.annotations.readOnlyHint, true);
    assert.equal(bandTool.annotations.destructiveHint, false);
    assert.equal(bandTool.annotations.openWorldHint, true);
    const dir = tmpWorkspace({ ".palsync/audithelm.json": JSON.stringify({ clientId: 7, host: "example.com" }) });
    try {
        const { client } = cliOptions(dir, NOISY12);
        const res = await bandTool.run({ workspaceDir: dir, audithelmClient: client }, {
            before: 100, after: 160, beforeDays: 28, afterDays: 28,
            forecastDirection: "up", published: PUBLISHED, k: 1, minVolume: 3, minWeeks: 4
        });
        const parsed = JSON.parse(res.message);
        assert.deepEqual(parsed.defaults, { k: 1, weeks: 12, minVolume: 3, minWeeks: 4 });
        close(parsed.band, 50); // 1 * 0.5 * 100
        assert.equal(parsed.verdict, "win");
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("growth_measure_band turns an AuditHelm failure into a toolError, never a throw", async () => {
    const dir = tmpWorkspace();
    try {
        // A client whose transport always fails: the tool must surface a
        // toolError with the AuditHelm code, not throw or guess a verdict.
        // (Building a not-configured client here would depend on the machine's
        // keychain and login state, so the unconfigured CLI case below pins
        // that path with an explicitly empty config instead.)
        const client = createClient({
            config: audithelmConfig(ENV),
            fetchImpl: async () => { throw new Error("ECONNREFUSED"); }
        });
        const res = await bandTool.run({ workspaceDir: dir, audithelmClient: client }, {
            before: 100, after: 140, beforeDays: 28, afterDays: 28,
            forecastDirection: "up", published: PUBLISHED, clientId: 7
        });
        assert.equal(res.toolError, true);
        assert.equal(res.isError, true);
        assert.equal(res.error, "network_error");
        assert.match(res.message, /network error/);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("growth_measure_band rejects a bad published date and a missing linked client as toolErrors", async () => {
    const dir = tmpWorkspace();
    try {
        const { client } = cliOptions(dir, FLAT12);
        const badDate = await bandTool.run({ workspaceDir: dir, audithelmClient: client }, {
            before: 100, after: 140, beforeDays: 28, afterDays: 28,
            forecastDirection: "up", published: "2026-02-30", clientId: 7
        });
        assert.equal(badDate.toolError, true);
        assert.match(badDate.message, /published must be a valid/);
        const noLink = await bandTool.run({ workspaceDir: dir, audithelmClient: client }, {
            before: 100, after: 140, beforeDays: 28, afterDays: 28,
            forecastDirection: "up", published: PUBLISHED
        });
        assert.equal(noLink.toolError, true);
        assert.match(noLink.message, /linked|Pass a clientId/);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

// --------------------------------------------------------------------- CLI

test("pal-growth proposals band prints verdict, band, change, and note (human and JSON)", async () => {
    const dir = tmpWorkspace({ ".palsync/audithelm.json": JSON.stringify({ clientId: 7, host: "example.com" }) });
    try {
        const human = await cliBand(
            ["band", "--before", "100", "--after", "140", "--before-days", "28", "--after-days", "28", "--direction", "up", "--published", PUBLISHED, "--dir", dir],
            cliOptions(dir, FLAT12).options);
        assert.equal(human.code, 0, human.stderr);
        assert.match(human.stdout, /Verdict: win/);
        assert.match(human.stdout, /Band: 20/);
        assert.match(human.stdout, /Change: 40/);
        assert.match(human.stdout, /Note: .*site-wide daily clicks/);

        const json = await cliBand(
            ["band", "--json", "--before", "100", "--after", "140", "--before-days", "28", "--after-days", "28", "--direction", "up", "--published", PUBLISHED, "--dir", dir],
            cliOptions(dir, FLAT12).options);
        assert.equal(json.code, 0, json.stderr);
        const parsed = JSON.parse(json.stdout);
        assert.equal(parsed.verdict, "win");
        close(parsed.band, 20);
        close(parsed.change, 40);
        assert.equal(parsed.published, PUBLISHED);
        assert.equal(parsed.clientId, 7);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("pal-growth proposals band exits 2 on bad usage", async () => {
    const dir = tmpWorkspace();
    try {
        const opts = { env: ENV, cwd: dir };
        const cases = [
            ["band", "--after", "1", "--before-days", "28", "--after-days", "28", "--published", PUBLISHED],            // missing --before
            ["band", "--before", "1", "--after-days", "28", "--before-days", "28", "--published", PUBLISHED],            // missing --after
            ["band", "--before", "1", "--after", "2", "--before-days", "28", "--after-days", "28", "--published", PUBLISHED], // missing --direction
            ["band", "--before", "1", "--after", "2", "--before-days", "28", "--after-days", "28", "--direction", "sideways", "--published", PUBLISHED],
            ["band", "--before", "1", "--after", "2", "--before-days", "28", "--after-days", "28", "--published", "2026-02-30"],
            ["band", "--before", "-1", "--after", "2", "--before-days", "28", "--after-days", "28", "--published", PUBLISHED],
            ["band", "--before", "1", "--after", "2", "--before-days", "0", "--after-days", "28", "--published", PUBLISHED],
            ["band", "--before", "1", "--after", "2", "--before-days", "28", "--after-days", "28", "--published", PUBLISHED, "extra"],
            ["band", "--before", "1", "--after", "2", "--before-days", "28", "--after-days", "28", "--published", PUBLISHED, "--bogus"],
            ["band", "--before", "1", "--before", "2", "--after", "2", "--before-days", "28", "--after-days", "28", "--published", PUBLISHED],
            ["band", "--before", "1", "--after", "2", "--before-days", "28", "--after-days", "28", "--published", PUBLISHED, "--today", "2026-01-01"],
            ["band", "--before", "1", "--after", "2", "--before-days", "28", "--after-days", "28", "--published", PUBLISHED, "--dir", path.join(dir, "nope")],
            // Blank or invalid numeric overrides (space and = forms).
            ["band", "--before", "1", "--after", "2", "--before-days", "28", "--after-days", "28", "--direction", "up", "--published", PUBLISHED, "--k="],
            ["band", "--before", "1", "--after", "2", "--before-days", "28", "--after-days", "28", "--direction", "up", "--published", PUBLISHED, "--k", ""],
            ["band", "--before", "1", "--after", "2", "--before-days", "28", "--after-days", "28", "--direction", "up", "--published", PUBLISHED, "--min-volume="],
            ["band", "--before", "1", "--after", "2", "--before-days", "28", "--after-days", "28", "--direction", "up", "--published", PUBLISHED, "--weeks", "0"],
            ["band", "--before", "1", "--after", "2", "--before-days", "28", "--after-days", "28", "--direction", "up", "--published", PUBLISHED, "--min-weeks", "2.5"],
            ["band", "--before", "1", "--after", "2", "--before-days", "28", "--after-days", "28", "--direction=", "--published", PUBLISHED],
            ["validate", "--before", "1", "--dir", dir],                                                                  // band flags on a file subcommand
            ["validate", "--min-weeks", "4", "--dir", dir]                                                                // override flag on a file subcommand
        ];
        for (const argv of cases) {
            const r = await cliBand(argv, opts);
            assert.equal(r.code, 2, argv.join(" ") + " -> " + r.stdout + r.stderr);
        }
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("pal-growth proposals band accepts validated overrides and echoes them in defaults", async () => {
    const dir = tmpWorkspace({ ".palsync/audithelm.json": JSON.stringify({ clientId: 7, host: "example.com" }) });
    try {
        const r = await cliBand(
            ["band", "--json", "--before", "100", "--after", "160", "--before-days", "28", "--after-days", "28", "--direction", "up", "--published", PUBLISHED, "--k", "1", "--weeks", "12", "--min-weeks", "4", "--min-volume=3", "--dir", dir],
            cliOptions(dir, NOISY12).options);
        assert.equal(r.code, 0, r.stderr);
        const parsed = JSON.parse(r.stdout);
        assert.deepEqual(parsed.defaults, { k: 1, weeks: 12, minVolume: 3, minWeeks: 4 });
        close(parsed.band, 50); // k=1 on cv 0.5 beats floor 20; change 60 > band -> win
        assert.equal(parsed.verdict, "win");
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("pal-growth proposals band exits 1 when AuditHelm is not configured", async () => {
    const dir = tmpWorkspace();
    try {
        // Inject a client built from an empty env (no keychain, no palsync
        // login fallback), so the outcome does not depend on machine state.
        const { emptyKeychain } = require("./helpers");
        const config = audithelmConfig({}, { workspaceDir: dir, keychain: emptyKeychain(), resolvePassword: () => ({ password: null }) });
        assert.ok(config.missing.length > 0, "fixture config must be unconfigured");
        const client = createClient({ config, fetchImpl: async () => { throw new Error("no network in tests"); } });
        const r = await cliBand(
            ["band", "--before", "100", "--after", "140", "--before-days", "28", "--after-days", "28", "--direction", "up", "--published", PUBLISHED, "--client-id", "7", "--dir", dir],
            { audithelmClient: client, env: ENV, cwd: dir });
        assert.equal(r.code, 1, r.stdout + r.stderr);
        assert.match(r.stderr, /not configured/);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
