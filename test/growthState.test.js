"use strict";
// Spec 54: src/core/growthState.js — profile stamp, due for measurement,
// calibration; plus the proposals CLI subcommands and MCP workspace binding.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { profileStamp, dueForMeasurement, calibration, parseMeasureAfterDays } = require("../src/core/growthState");
const { tmpWorkspace } = require("./helpers");

const BIN = path.join(__dirname, "..", "bin", "pal-growth.js");

function proposalText({ status = "PUBLISHED", type = "tech-seo", goal = "clicks", published = "2026-01-01", measureAfter = "28 days after publish (default)", forecast = "clicks up", forecastAccurate = "", nextCheck = "" } = {}) {
    const lines = [
        "# Proposal",
        "",
        "- **Status:** " + status,
        "- **Type:** " + type,
        "- **Goal Metric:** " + goal,
        "- **Forecast:** " + forecast,
        ...(forecastAccurate !== "" ? ["- **Forecast Accurate:** " + forecastAccurate] : []),
        "- **Measure After:** " + measureAfter,
        "- **Published:** " + published,
        "",
        "## Summary",
        "",
        "Fix the title.",
        "",
        "## Measurement",
        "",
        ...(nextCheck ? ["Next Check: " + nextCheck] : []),
        ""
    ];
    return lines.join("\n");
}

function strategyLog(rows) {
    return "# Strategy\n\n- **Profile confirmedAt:** 2026-01-01 (from `.palsync/growth-profile.json`)\n\n## 7. Decision Log\n\n| Date | Proposal / Skill | Decision / Change Summary | Outcome / Status |\n| --- | --- | --- | --- |\n" + rows.join("\n") + "\n";
}

test("growthState: profileStamp match, mismatch, and each missing file", () => {
    const stampFile = "- **Profile confirmedAt:** 2026-01-01 (from `.palsync/growth-profile.json`)\n";
    const cases = [
        [{ ".palsync/growth-profile.json": JSON.stringify({ confirmedAt: "2026-01-01" }), "STRATEGY.md": stampFile },
            { profileConfirmedAt: "2026-01-01", strategyConfirmedAt: "2026-01-01", match: true, reason: null }],
        [{ ".palsync/growth-profile.json": JSON.stringify({ confirmedAt: "2026-02-01" }), "STRATEGY.md": stampFile },
            { profileConfirmedAt: "2026-02-01", strategyConfirmedAt: "2026-01-01", match: false,
              reason: "Profile confirmedAt 2026-02-01 does not match Strategy confirmedAt 2026-01-01; run seo-direction first." }],
        [{ "STRATEGY.md": stampFile },
            { profileConfirmedAt: null, strategyConfirmedAt: "2026-01-01", match: false,
              reason: "Profile confirmedAt is missing (.palsync/growth-profile.json)." }],
        [{ ".palsync/growth-profile.json": JSON.stringify({ confirmedAt: "2026-01-01" }) },
            { profileConfirmedAt: "2026-01-01", strategyConfirmedAt: null, match: false,
              reason: "Strategy confirmedAt is missing (STRATEGY.md Profile confirmedAt)." }],
        [{},
            { profileConfirmedAt: null, strategyConfirmedAt: null, match: false,
              reason: "Profile confirmedAt is missing (.palsync/growth-profile.json)." }]
    ];
    for (const [files, expected] of cases) {
        const dir = tmpWorkspace(files);
        try { assert.deepEqual(profileStamp(dir), expected); }
        finally { fs.rmSync(dir, { recursive: true, force: true }); }
    }
});

test("growthState: parseMeasureAfterDays takes the first integer before 'day'", () => {
    assert.equal(parseMeasureAfterDays("28 days after publish (default)"), 28);
    assert.equal(parseMeasureAfterDays("14 days"), 14);
    assert.equal(parseMeasureAfterDays("after 7 days"), 7);
    assert.equal(parseMeasureAfterDays("7-day check"), 7);
    assert.equal(parseMeasureAfterDays("1 day"), 1);
    assert.equal(parseMeasureAfterDays("soon"), null);
    assert.equal(parseMeasureAfterDays(""), null);
    assert.equal(parseMeasureAfterDays(undefined), null);
    // Review item 7: only a complete non-negative integer token counts.
    assert.equal(parseMeasureAfterDays("2x28 days"), null, "glued digit run is not a token");
    assert.equal(parseMeasureAfterDays("2.5 days"), null, "a decimal is not an integer token");
    assert.equal(parseMeasureAfterDays("-5 days"), null, "a negative count is not accepted");
    assert.equal(parseMeasureAfterDays("x28 days"), null, "letter-glued digits are not a token");
});

test("growthState: due by Published + Measure After; unparseable falls back to 28 days with a warning", () => {
    const dir = tmpWorkspace({
        "proposals/001-a.md": proposalText({ published: "2026-01-01", measureAfter: "28 days after publish (default)" }),
        "proposals/002-b.md": proposalText({ published: "2026-01-01", measureAfter: "soon" }),
        "proposals/003-c.md": proposalText({ published: "2026-01-20", measureAfter: "28 days" }),
        "proposals/004-d.md": proposalText({ status: "DRAFT", published: "" }),
        "proposals/005-e.md": proposalText({ status: "OWNER_DONE", type: "off-site", published: "2026-01-01", measureAfter: "14 days" })
    });
    try {
        const early = dueForMeasurement(dir, "2026-01-28");
        assert.deepEqual(early.due, ["005"], "only the 14-day proposal is due on day 27");
        assert.equal(early.today, "2026-01-28");
        const onDate = dueForMeasurement(dir, "2026-01-29");
        assert.deepEqual(onDate.due, ["001", "002", "005"], "28 days after 2026-01-01 is 2026-01-29 (inclusive)");
        assert.deepEqual(onDate.warnings, [{
            id: "002",
            message: "Proposal 002 has an unparseable Measure After (\"soon\"); using the default 28 days."
        }]);
        const later = dueForMeasurement(dir, "2026-02-17");
        assert.deepEqual(later.due, ["001", "002", "003", "005"]);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("growthState: due by Measurement Next Check even before the date rule", () => {
    const dir = tmpWorkspace({
        "proposals/001-a.md": proposalText({ published: "2026-01-01", nextCheck: "2026-01-10" }),
        "proposals/002-b.md": proposalText({ published: "2026-01-01", nextCheck: "2026-02-01" }),
        "proposals/003-c.md": proposalText({ status: "PUBLISHED", published: "not-a-date", nextCheck: "2026-01-05" }),
        "proposals/004-d.md": proposalText({ status: "MEASURED", published: "2026-01-01", nextCheck: "2026-01-05" })
    });
    try {
        const res = dueForMeasurement(dir, "2026-01-15");
        assert.deepEqual(res.due, ["001", "003", "004"], "Next Check on/before today makes a proposal due, even with an invalid Published date");
        // Review item 7: a PUBLISHED proposal with a malformed Published date warns.
        assert.deepEqual(res.warnings, [{
            id: "003",
            message: "Proposal 003 is PUBLISHED but has a missing or malformed Published date (\"not-a-date\"); it cannot become due by date until Published is fixed."
        }]);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("growthState: a future Next Check suppresses a date-rule due proposal (re-review 3)", () => {
    const dir = tmpWorkspace({
        "proposals/001-a.md": proposalText({ published: "2026-01-01", measureAfter: "7 days", nextCheck: "2026-02-15" }),
        "proposals/002-b.md": proposalText({ published: "2026-01-01", measureAfter: "7 days" })
    });
    try {
        const beforeNextCheck = dueForMeasurement(dir, "2026-01-20");
        assert.deepEqual(beforeNextCheck.due, ["002"],
            "on 2026-01-20 both are past Published+7 days, but 001 waits for its Next Check");
        const onNextCheck = dueForMeasurement(dir, "2026-02-15");
        assert.deepEqual(onNextCheck.due, ["001", "002"], "at its Next Check, 001 becomes due");
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("growthState: invalid today is an error; a missing proposals dir is a fresh workspace (review item 6)", () => {
    const dir = tmpWorkspace({ "proposals/001-a.md": proposalText({}) });
    try {
        assert.throws(() => dueForMeasurement(dir, "2026-13-40"), /today must be a YYYY-MM-DD date/);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
    const empty = tmpWorkspace();
    try {
        const due = dueForMeasurement(empty, "2026-01-29");
        assert.deepEqual(due.due, [], "fresh workspace: nothing due");
        assert.equal(due.warnings.length, 1);
        assert.equal(due.warnings[0].id, null);
        assert.match(due.warnings[0].message, /does not exist yet/);
        const calib = calibration(empty);
        assert.deepEqual({ ...calib.byType }, {}, "fresh workspace: no calibration Types");
        assert.equal(calib.warnings.length, 1);
        assert.match(calib.warnings[0].message, /does not exist yet/);
    } finally { fs.rmSync(empty, { recursive: true, force: true }); }
});

test("growthState: a wide gap after a list marker is indented code, not a fence; a later Next Check still counts (re-review 7)", () => {
    const dir = tmpWorkspace({
        "proposals/001-a.md": [
            "# Proposal",
            "",
            "- **Status:** PUBLISHED",
            "- **Type:** tech-seo",
            "- **Goal Metric:** clicks",
            "- **Measure After:** 28 days",
            "- **Published:** 2026-01-01",
            "",
            "## Summary",
            "",
            "Fix the title.",
            "",
            "## Measurement",
            "",
            "-     ```",
            "  Next Check: 2026-01-05",
            "  ```",
            ""
        ].join("\n")
    });
    try {
        const res = dueForMeasurement(dir, "2026-01-15");
        assert.deepEqual(res.due, ["001"],
            "the `-     ```` ```` line is indented code, not a fence, so the Next Check after it still counts");
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("growthState: an indented-code Next Check example cannot change the due result (review fix 1)", () => {
    const example = indented => [
        "# Proposal",
        "",
        "- **Status:** PUBLISHED",
        "- **Type:** tech-seo",
        "- **Goal Metric:** clicks",
        "- **Measure After:** 7 days",
        "- **Published:** 2026-01-01",
        "",
        "## Summary",
        "",
        "Fix the title.",
        "",
        "## Measurement",
        "",
        indented,
        ""
    ].join("\n");
    const dir = tmpWorkspace({
        // Indented code example (4 columns, no list item): must be ignored, so
        // the date rule decides. On 2026-01-20 the proposal IS due (7 days
        // after 2026-01-01); the old matcher read the example anywhere and
        // wrongly held it until 2099.
        "proposals/001-a.md": example("    Next Check: 2099-01-01"),
        // A real top-level field line still counts in both directions.
        "proposals/002-b.md": example("Next Check: 2099-01-01").replace("## Summary", "## Summary"),
        // An early indented example must not make a not-yet-due proposal due.
        "proposals/003-c.md": example("    Next Check: 2026-01-02").replace("- **Measure After:** 7 days", "- **Measure After:** 28 days")
    });
    try {
        const res = dueForMeasurement(dir, "2026-01-20");
        assert.deepEqual(res.due, ["001"],
            "only the real field line (002, future date) is held; the indented examples (001 past date rule, 003 before 28 days) never override");
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("growthState: calibration uses the real Decision Log row after a thematic break and an indented fence (re-review 6)", () => {
    const dir = tmpWorkspace({
        "STRATEGY.md": strategyLog([
            "- - -",
            "  ```",
            "| 2026-02-10 | Calibration | tech-seo: 0/9 forecasts accurate | - |",
            "  ```",
            "| 2026-01-10 | Calibration | tech-seo: 3/4 forecasts accurate | - |"
        ])
    });
    try {
        assert.deepEqual(calibration(dir).byType["tech-seo"], { accurate: 3, measured: 4, adjust: 0, source: "decision-log" },
            "the break is not a list item, the indented fence masks only the fake row, and the real row counts");
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("growthState: calibration counts Forecast Accurate labels; adjust -1 only at Y>=3 and X/Y<50%", () => {
    const mk = (id, accurate, type = "tech-seo") => proposalText({
        status: "MEASURED", type, published: "2026-01-01", forecastAccurate: accurate
    });
    const dir = tmpWorkspace({
        "proposals/001-a.md": mk("001", "no"),
        "proposals/002-b.md": mk("002", "no"),
        "proposals/003-c.md": mk("003", "yes"),
        "proposals/004-d.md": mk("004", "n/a"),
        "proposals/005-e.md": mk("005", "yes", "new-page"),
        "proposals/006-f.md": mk("006", "yes", "new-page"),
        "proposals/007-g.md": mk("007", "no", "new-page"),
        "proposals/008-h.md": mk("008", "yes", "new-page"),
        "proposals/009-i.md": mk("009", "no", "tier1-page-optimize"),
        "proposals/010-j.md": mk("010", "no", "tier1-page-optimize")
    });
    try {
        const res = calibration(dir).byType;
        assert.deepEqual(res["tech-seo"], { accurate: 1, measured: 3, adjust: -1, source: "proposals" },
            "1/3 is just below 50% with Y=3; n/a is not counted");
        assert.deepEqual(res["new-page"], { accurate: 3, measured: 4, adjust: 0, source: "proposals" });
        assert.deepEqual(res["tier1-page-optimize"], { accurate: 0, measured: 2, adjust: 0, source: "proposals" },
            "Y=2 never adjusts, even at 0/2");
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("growthState: calibration at exactly 50% does not adjust", () => {
    const mk = (accurate) => proposalText({ status: "MEASURED", type: "cro-update", published: "2026-01-01", forecastAccurate: accurate });
    const dir = tmpWorkspace({
        "proposals/001-a.md": mk("yes"),
        "proposals/002-b.md": mk("no"),
        "proposals/003-c.md": mk("yes"),
        "proposals/004-d.md": mk("no")
    });
    try {
        assert.deepEqual(calibration(dir).byType["cro-update"], { accurate: 2, measured: 4, adjust: 0, source: "proposals" });
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("growthState: calibration falls back to the latest Decision Log row only when a Type has no label at all (review items 4-5)", () => {
    const dir = tmpWorkspace({
        "proposals/001-a.md": proposalText({ status: "MEASURED", type: "tech-seo", published: "2026-01-01" }),
        "proposals/002-b.md": proposalText({ status: "MEASURED", type: "tier1-page-optimize", published: "2026-01-01", forecastAccurate: "n/a" }),
        "proposals/003-c.md": proposalText({ status: "MEASURED", type: "new-page", published: "2026-01-01", forecastAccurate: "yes" }),
        "proposals/004-d.md": proposalText({ status: "MEASURED", type: "new-page", published: "2026-01-01", forecastAccurate: "yes" }),
        "STRATEGY.md": [
            "# Strategy",
            "",
            "| 2026-03-01 | Calibration | tech-seo: 0/9 forecasts accurate | - |",
            "",
            "## 7. Decision Log",
            "",
            "| Date | Proposal / Skill | Decision / Change Summary | Outcome / Status |",
            "| --- | --- | --- | --- |",
            "| 2026-01-10 | Calibration | tech-seo: 3/4 forecasts accurate | - |",
            "| 2026-02-10 | Calibration | tech-seo: 1/3 forecasts accurate | - |",
            "| 2026-02-11 | Calibration | new-page: 0/5 forecasts accurate | - |",
            "| 2026-02-12 | Calibration | tier1-page-optimize: 0/4 forecasts accurate | - |",
            "",
            "## 8. Off-Site & AI Visibility",
            "",
            "| 2026-04-01 | Calibration | tech-seo: 0/9 forecasts accurate | - |",
            ""
        ].join("\n")
    });
    try {
        const res = calibration(dir).byType;
        assert.deepEqual(res["tech-seo"], { accurate: 1, measured: 3, adjust: -1, source: "decision-log" },
            "latest row inside ## 7 wins; rows in other sections never count");
        assert.deepEqual(res["tier1-page-optimize"], { accurate: 0, measured: 0, adjust: 0, source: "proposals" },
            "review item 4: an n/a-only Type has a label, so no fallback and adjust 0");
        assert.deepEqual(res["new-page"], { accurate: 2, measured: 2, adjust: 0, source: "proposals" },
            "labels win over the Decision Log row when present");
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("growthState: a fenced example Calibration row never counts (spec 58 re-review 4)", () => {
    const dir = tmpWorkspace({
        "STRATEGY.md": strategyLog([
            "| 2026-01-10 | Calibration | tech-seo: 3/4 forecasts accurate | - |",
            "~~~",
            "| 2026-02-10 | Calibration | tech-seo: 0/9 forecasts accurate | - |",
            "~~~",
            "````",
            "```",
            "| 2026-02-11 | Calibration | tech-seo: 0/8 forecasts accurate | - |",
            "```",
            "````"
        ])
    });
    try {
        assert.deepEqual(calibration(dir).byType["tech-seo"], { accurate: 3, measured: 4, adjust: 0, source: "decision-log" });
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("growthState: a no-break space after ## does not end the Decision Log (spec 58 final review)", () => {
    const dir = tmpWorkspace({
        "STRATEGY.md": strategyLog([
            "##\u00a0Not a heading",
            "| 2026-01-10 | Calibration | tech-seo: 3/4 forecasts accurate | - |"
        ])
    });
    try {
        assert.deepEqual(calibration(dir).byType["tech-seo"], { accurate: 3, measured: 4, adjust: 0, source: "decision-log" });
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("growthState: CLI stamp/due/calibration subcommands, exit codes, and arity", () => {
    const dir = tmpWorkspace({
        ".palsync/growth-profile.json": JSON.stringify({ confirmedAt: "2026-01-01" }),
        "STRATEGY.md": "- **Profile confirmedAt:** 2026-01-01 (from `.palsync/growth-profile.json`)\n\n## 7. Decision Log\n\n| Date | Proposal / Skill | Decision / Change Summary | Outcome / Status |\n| --- | --- | --- | --- |\n| 2026-01-10 | Calibration | tech-seo: 1/3 forecasts accurate | - |\n",
        "proposals/001-a.md": proposalText({ published: "2026-01-01" }),
        "proposals/002-b.md": proposalText({ status: "MEASURED", published: "2026-01-01", forecastAccurate: "no" }),
        "proposals/003-c.md": proposalText({ status: "MEASURED", published: "2026-01-01", forecastAccurate: "no" }),
        "proposals/004-d.md": proposalText({ status: "MEASURED", published: "2026-01-01", forecastAccurate: "no" })
    });
    const run = (args) => spawnSync(process.execPath, [BIN, "proposals", ...args], { encoding: "utf8" });
    try {
        let r = run(["stamp", "--json", "--dir", dir]);
        assert.equal(r.status, 0, r.stderr);
        assert.equal(JSON.parse(r.stdout).match, true);

        r = run(["stamp", "--dir", dir, "extra"]);
        assert.equal(r.status, 2, "extra positional arg is bad usage");

        r = run(["due", "--json", "--dir", dir, "--today", "2026-01-29"]);
        assert.equal(r.status, 0, r.stderr);
        assert.deepEqual(JSON.parse(r.stdout).due, ["001"]);

        r = run(["due", "--today=2026-01-29", "--dir", dir]);
        assert.equal(r.status, 0, r.stderr);
        assert.match(r.stdout, /1 proposals due for measurement: 001\. Run \/growth-measure\./);

        r = run(["due", "--today", "not-a-date", "--dir", dir]);
        assert.equal(r.status, 2, "invalid --today is bad usage");

        r = run(["calibration", "--json", "--dir", dir]);
        assert.equal(r.status, 0, r.stderr);
        assert.deepEqual(JSON.parse(r.stdout).byType["tech-seo"], { accurate: 0, measured: 3, adjust: -1, source: "proposals" });

        // Review item 8: top-level and proposals help name every subcommand.
        r = spawnSync(process.execPath, [BIN, "--help"], { encoding: "utf8" });
        assert.equal(r.status, 0, r.stderr);
        assert.match(r.stdout, /<validate\|can-execute\|stamp\|due\|calibration\|band>/);
        r = run(["--help"]);
        assert.equal(r.status, 0, r.stderr);
        assert.match(r.stdout, /pal-growth proposals stamp/);
        assert.match(r.stdout, /pal-growth proposals due/);
        assert.match(r.stdout, /pal-growth proposals calibration/);
        assert.match(r.stdout, /due\/calibration ran/, "USAGE spells out the due/calibration exit code");

        r = run(["stamp", "--today", "2026-01-29", "--dir", dir]);
        assert.equal(r.status, 2, "--today is only for due");

        const empty = tmpWorkspace();
        try {
            // Review item 6: a default missing proposals dir is a fresh
            // workspace for due/calibration (exit 0 + warning), but stays an
            // error for validate/can-execute.
            r = run(["due", "--json", "--dir", empty]);
            assert.equal(r.status, 0, r.stderr);
            assert.deepEqual(JSON.parse(r.stdout).due, []);
            assert.match(JSON.parse(r.stdout).warnings[0].message, /does not exist yet/);
            r = run(["calibration", "--json", "--dir", empty]);
            assert.equal(r.status, 0, r.stderr);
            assert.deepEqual(JSON.parse(r.stdout).byType, {});
            assert.match(JSON.parse(r.stdout).warnings[0].message, /does not exist yet/);
            r = run(["validate", "--dir", empty]);
            assert.equal(r.status, 2, "validate keeps the missing-dir error");
            r = run(["can-execute", "001", "--dir", empty]);
            assert.equal(r.status, 2, "can-execute keeps the missing-dir error");
            // Review item 10: an explicit --dir that does not exist is exit 2.
            r = run(["due", "--dir", path.join(empty, "nope")]);
            assert.equal(r.status, 2, "explicit nonexistent --dir is bad usage");
            r = run(["stamp", "--dir", path.join(empty, "nope")]);
            assert.equal(r.status, 2, "explicit nonexistent --dir is bad usage for stamp too");
            r = run(["stamp", "--json", "--dir", empty]);
            assert.equal(r.status, 1, "stamp mismatch (both stamps missing) is exit 1");
            assert.equal(JSON.parse(r.stdout).match, false);
        } finally { fs.rmSync(empty, { recursive: true, force: true }); }
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("growthState: MCP tools read workspace files only and bind dir to the workspace", async () => {
    const { GROWTH_TOOLS } = require("../src/mcp/growthTools");
    const stamp = GROWTH_TOOLS.find(t => t.name === "growth_profile_stamp");
    const due = GROWTH_TOOLS.find(t => t.name === "growth_measure_due");
    const calib = GROWTH_TOOLS.find(t => t.name === "growth_calibration");
    assert.ok(stamp && due && calib, "all three spec-54 tools exist");
    for (const tool of [stamp, due, calib]) {
        assert.equal(tool.needsCtx, false, tool.name);
        assert.equal(tool.annotations.readOnlyHint, true, tool.name);
    }
    assert.ok(!("profileConfirmedAt" in stamp.inputShape), "growth_profile_stamp takes no stamp inputs");
    assert.ok(!("strategyConfirmedAt" in stamp.inputShape), "growth_profile_stamp takes no stamp inputs");
    assert.ok(!("today" in calib.inputShape), "growth_calibration takes no date input");

    const dir = tmpWorkspace({
        ".palsync/growth-profile.json": JSON.stringify({ confirmedAt: "2026-01-01" }),
        "STRATEGY.md": "- **Profile confirmedAt:** 2026-01-01 (from `.palsync/growth-profile.json`)\n",
        "proposals/001-a.md": proposalText({ published: "2026-01-01" }),
        "proposals/002-b.md": proposalText({ status: "MEASURED", published: "2026-01-01", forecastAccurate: "yes" })
    });
    try {
        // Injected stamps are ignored: the workspace files say "match".
        const s = await stamp.run({ workspaceDir: dir }, { profileConfirmedAt: "1999-01-01", strategyConfirmedAt: "1999-01-01" });
        assert.equal(s.match, true, s.message);
        assert.equal(s.profileConfirmedAt, "2026-01-01");

        const d = await due.run({ workspaceDir: dir }, { today: "2026-01-29" });
        assert.deepEqual(d.due, ["001"], d.message);

        const badToday = await due.run({ workspaceDir: dir }, { today: "not-a-date" });
        assert.equal(badToday.ok, false);
        assert.equal(badToday.toolError, true, "invalid today is a tool error");

        const c = await calib.run({ workspaceDir: dir }, {});
        assert.deepEqual(c.byType["tech-seo"], { accurate: 1, measured: 1, adjust: 0, source: "proposals" }, c.message);

        // dir escaping the workspace (absolute path and symlink) is refused.
        const outside = tmpWorkspace({ "proposals/001-x.md": proposalText({}) });
        try {
            for (const tool of [stamp, due, calib]) {
                const escape = await tool.run({ workspaceDir: dir }, { dir: outside, today: "2026-01-29" });
                assert.equal(escape.ok, false, tool.name);
                assert.equal(escape.toolError, true, tool.name + ": " + escape.message);
                assert.match(escape.error, /escapes the workspace/, tool.name);
            }
            fs.symlinkSync(outside, path.join(dir, "link-out"));
            const symlinked = await due.run({ workspaceDir: dir }, { dir: "link-out" });
            assert.equal(symlinked.ok, false);
            assert.match(symlinked.error, /escapes the workspace/);
        } finally { fs.rmSync(outside, { recursive: true, force: true }); }

        // Review item 6: a default missing proposals dir (fresh workspace)
        // returns empty results plus a warning for due/calibration; stamp
        // still works. An explicit nonexistent dir is a tool error (item 10).
        const bare = tmpWorkspace({
            ".palsync/growth-profile.json": JSON.stringify({ confirmedAt: "2026-01-01" }),
            "STRATEGY.md": "- **Profile confirmedAt:** 2026-01-01 (from `.palsync/growth-profile.json`)\n"
        });
        try {
            const s2 = await stamp.run({ workspaceDir: bare }, {});
            assert.equal(s2.match, true, s2.message);
            const d2 = await due.run({ workspaceDir: bare }, { today: "2026-01-29" });
            assert.notEqual(d2.toolError, true, d2.message);
            assert.deepEqual(d2.due, [], d2.message);
            assert.match(d2.warnings[0].message, /does not exist yet/);
            const c2 = await calib.run({ workspaceDir: bare }, {});
            assert.notEqual(c2.toolError, true, c2.message);
            assert.deepEqual({ ...c2.byType }, {}, c2.message);
            assert.match(c2.warnings[0].message, /does not exist yet/);
            for (const tool of [due, calib]) {
                const res = await tool.run({ workspaceDir: bare }, { dir: "nope", today: "2026-01-29" });
                assert.equal(res.ok, false, tool.name + ": explicit nonexistent dir must refuse");
                assert.equal(res.toolError, true, tool.name + ": " + res.message);
                assert.match(res.error, /does not exist or cannot be read/, tool.name);
            }
            const s3 = await stamp.run({ workspaceDir: bare }, { dir: "nope" });
            assert.equal(s3.toolError, true, "stamp: explicit nonexistent dir must refuse");
            assert.match(s3.error, /does not exist/);
        } finally { fs.rmSync(bare, { recursive: true, force: true }); }
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("growthState: MCP due/calibration use the resolved dir list, not the workspace root (review item 1)", async () => {
    const { GROWTH_TOOLS } = require("../src/mcp/growthTools");
    const due = GROWTH_TOOLS.find(t => t.name === "growth_measure_due");
    const calib = GROWTH_TOOLS.find(t => t.name === "growth_calibration");
    const dir = tmpWorkspace({
        "STRATEGY.md": "- **Profile confirmedAt:** 2026-01-01\n",
        "proposals/001-root.md": proposalText({ published: "2026-01-01" }),
        "sub/proposals/002-sub.md": proposalText({ status: "MEASURED", type: "new-page", published: "2026-01-01", forecastAccurate: "yes" })
    });
    try {
        const atRoot = await due.run({ workspaceDir: dir }, { today: "2026-01-29" });
        assert.deepEqual(atRoot.due, ["001"], atRoot.message);
        const atSub = await due.run({ workspaceDir: dir }, { dir: "sub", today: "2026-01-29" });
        assert.deepEqual(atSub.due, [], "the subdir list has no PUBLISHED proposal: " + atSub.message);
        const cSub = await calib.run({ workspaceDir: dir }, { dir: "sub" });
        assert.deepEqual(cSub.byType["new-page"], { accurate: 1, measured: 1, adjust: 0, source: "proposals" }, cSub.message);
        assert.equal(cSub.byType["tech-seo"], undefined, "root proposals must not leak into a dir-scoped call");
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("growthState: symlinked profile, STRATEGY, and proposal files escaping the workspace are refused (review item 2)", async () => {
    const { GROWTH_TOOLS } = require("../src/mcp/growthTools");
    const stamp = GROWTH_TOOLS.find(t => t.name === "growth_profile_stamp");
    const due = GROWTH_TOOLS.find(t => t.name === "growth_measure_due");
    const calib = GROWTH_TOOLS.find(t => t.name === "growth_calibration");
    const canExecute = GROWTH_TOOLS.find(t => t.name === "growth_can_execute");
    const outside = tmpWorkspace({ "secret.md": proposalText({ published: "2026-01-01" }) });
    const dir = tmpWorkspace({ "proposals/001-a.md": proposalText({ published: "2026-01-01" }) });
    try {
        // Symlinked proposal file pointing outside the workspace.
        fs.symlinkSync(path.join(outside, "secret.md"), path.join(dir, "proposals", "002-link.md"));
        for (const [tool, args] of [[due, { today: "2026-01-29" }], [calib, {}]]) {
            const res = await tool.run({ workspaceDir: dir }, args);
            assert.equal(res.toolError, true, tool.name + ": " + res.message);
            assert.match(res.error, /escapes the workspace/, tool.name);
        }
        fs.rmSync(path.join(dir, "proposals", "002-link.md"));
        // Symlinked STRATEGY.md pointing outside.
        fs.writeFileSync(path.join(outside, "STRATEGY.md"), "- **Profile confirmedAt:** 2026-01-01\n");
        fs.symlinkSync(path.join(outside, "STRATEGY.md"), path.join(dir, "STRATEGY.md"));
        const s = await stamp.run({ workspaceDir: dir }, {});
        assert.equal(s.toolError, true, s.message);
        assert.match(s.error, /escapes the workspace/);
        fs.rmSync(path.join(dir, "STRATEGY.md"));
        // Symlinked profile pointing outside.
        fs.mkdirSync(path.join(dir, ".palsync"), { recursive: true });
        fs.writeFileSync(path.join(outside, "profile.json"), JSON.stringify({ confirmedAt: "2026-01-01" }));
        fs.symlinkSync(path.join(outside, "profile.json"), path.join(dir, ".palsync", "growth-profile.json"));
        const s2 = await stamp.run({ workspaceDir: dir }, {});
        assert.equal(s2.toolError, true, s2.message);
        assert.match(s2.error, /escapes the workspace/);
        // can-execute reads the same stamp files: it must refuse too.
        const ce = await canExecute.run({ workspaceDir: dir }, { id: "001" });
        assert.equal(ce.toolError, true, ce.message);
        assert.match(ce.error, /escapes the workspace/);
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
        fs.rmSync(outside, { recursive: true, force: true });
    }
});

test("growthState: MCP and CLI loaders refuse an outside symlink without reading it and never open a FIFO (re-review 2)", async () => {
    const { GROWTH_TOOLS } = require("../src/mcp/growthTools");
    const validate = GROWTH_TOOLS.find(t => t.name === "growth_proposals_validate");
    const due = GROWTH_TOOLS.find(t => t.name === "growth_measure_due");
    const isRoot = typeof process.getuid === "function" && process.getuid() === 0;
    const outside = tmpWorkspace({ "secret.md": proposalText({ status: "APPROVED", published: "2026-01-01" }) });
    const dir = tmpWorkspace({ "proposals/001-a.md": proposalText({ published: "2026-01-01" }) });
    try {
        const outsideFile = path.join(outside, "secret.md");
        if (!isRoot) fs.chmodSync(outsideFile, 0o000);
        fs.symlinkSync(outsideFile, path.join(dir, "proposals", "002-link.md"));
        // The escape refusal (not a read error) proves the file was never opened.
        for (const [tool, args] of [[validate, {}], [due, { today: "2026-01-29" }]]) {
            const res = await tool.run({ workspaceDir: dir }, args);
            assert.equal(res.toolError, true, tool.name + ": " + res.message);
            assert.match(res.error, /escapes the workspace/, tool.name);
        }
        const cli = spawnSync(process.execPath, [BIN, "proposals", "validate", "--json", "--dir", dir], { encoding: "utf8" });
        assert.equal(cli.status, 2, "CLI validate refuses the escaping symlink: " + cli.stdout + cli.stderr);
        fs.rmSync(path.join(dir, "proposals", "002-link.md"));
        if (!isRoot) fs.chmodSync(outsideFile, 0o644);

        const fifo = spawnSync("mkfifo", [path.join(dir, "proposals", "003-pipe.md")], { encoding: "utf8" });
        if (fifo.status === 0) {
            const res = await validate.run({ workspaceDir: dir }, {});
            assert.equal(res.toolError, true, res.message);
            assert.match(res.error, /not a regular file/, "a FIFO is refused by stat, never opened");
            const cliFifo = spawnSync(process.execPath, [BIN, "proposals", "validate", "--json", "--dir", dir], { encoding: "utf8", timeout: 15000 });
            assert.equal(cliFifo.status, 2, "CLI validate refuses the FIFO without hanging");
            fs.rmSync(path.join(dir, "proposals", "003-pipe.md"));
        }
    } finally {
        if (!isRoot) { try { fs.chmodSync(path.join(outside, "secret.md"), 0o644); } catch (err) { /* gone */ } }
        fs.rmSync(dir, { recursive: true, force: true });
        fs.rmSync(outside, { recursive: true, force: true });
    }
});

test("growthState: result() envelope cannot be clobbered by a Type named message or __proto__ (review item 9)", async () => {
    const { GROWTH_TOOLS, result } = require("../src/mcp/growthTools");
    const calib = GROWTH_TOOLS.find(t => t.name === "growth_calibration");
    // Unit-level: a "__proto__" data key stays an ordinary own property.
    const env = result(Object.fromEntries([["__proto__", { accurate: 1 }]]));
    assert.equal(Object.getPrototypeOf(env), null);
    assert.deepEqual(env["__proto__"], { accurate: 1 });
    assert.equal(typeof env.message, "string");
    const dir = tmpWorkspace({
        "STRATEGY.md": "- **Profile confirmedAt:** 2026-01-01\n",
        "proposals/001-a.md": proposalText({ status: "MEASURED", type: "message", published: "2026-01-01", forecastAccurate: "yes" }),
        "proposals/002-b.md": proposalText({ status: "MEASURED", type: "__proto__", published: "2026-01-01", forecastAccurate: "no" })
    });
    try {
        const c = await calib.run({ workspaceDir: dir }, {});
        assert.notEqual(c.toolError, true, c.message);
        assert.equal(typeof c.message, "string", "envelope message stays the JSON text");
        assert.deepEqual(c.byType["message"], { accurate: 1, measured: 1, adjust: 0, source: "proposals" });
        assert.deepEqual(c.byType["__proto__"], { accurate: 0, measured: 1, adjust: 0, source: "proposals" });
        assert.equal(Object.getPrototypeOf(c.byType), null, "byType stays null-prototype");
        const messageText = JSON.parse(c.message);
        assert.deepEqual(messageText.byType["__proto__"], { accurate: 0, measured: 1, adjust: 0, source: "proposals" });
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
