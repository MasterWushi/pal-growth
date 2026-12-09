"use strict";
// templates/CHECKLIST.template.md is the shipped source of truth for the playbook Part 5 item IDs
// (seo-playbook/ is not in git). These checks freeze the ID set so an edit cannot drop or rename one.
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const TEMPLATE = path.resolve(__dirname, "..", "templates", "CHECKLIST.template.md");
const ID_RE = /^(G[0-6]\.[0-9]+|M[0-9]+|Q[0-9]+|N-[A-Z]+[0-9]+)$/;
const TOTAL = 140;
const G_COUNTS = { 0: 10, 1: 21, 2: 8, 3: 9, 4: 15, 5: 8, 6: 9 };

function rows() {
    return fs.readFileSync(TEMPLATE, "utf8").split("\n")
        .filter((l) => /^\| [A-Z]/.test(l) && !l.startsWith("| ID |"))
        .map((l) => l.split("|").map((c) => c.trim()).slice(1, -1));
}

test("checklist IDs are unique, well-formed, and frozen at the playbook count", () => {
    const ids = rows().map((r) => r[0]);
    assert.strictEqual(ids.length, TOTAL);
    assert.strictEqual(new Set(ids).size, ids.length, "duplicate checklist ID");
    for (const id of ids) assert.match(id, ID_RE);
});

test("G IDs run G0.1-G6.9 with no gap per stage", () => {
    const ids = rows().map((r) => r[0]).filter((id) => id.startsWith("G"));
    for (const [stage, n] of Object.entries(G_COUNTS)) {
        const got = ids.filter((id) => id.startsWith(`G${stage}.`)).map((id) => Number(id.split(".")[1]));
        assert.deepStrictEqual(got, Array.from({ length: n }, (_, i) => i + 1), `stage ${stage}`);
    }
    assert.ok(ids.includes("G6.9"));
});

test("M, Q, and N series have no gap", () => {
    const ids = rows().map((r) => r[0]);
    const groups = {};
    for (const id of ids) {
        const m = id.match(/^(M|Q|N-[A-Z]+)([0-9]+)$/);
        if (m) (groups[m[1]] ||= []).push(Number(m[2]));
    }
    for (const [prefix, nums] of Object.entries(groups)) {
        assert.deepStrictEqual(nums, Array.from({ length: nums.length }, (_, i) => i + 1), prefix);
    }
});

test("every row starts open with an empty evidence cell, and G6.2/G6.3 wait for month 3", () => {
    for (const r of rows()) {
        assert.strictEqual(r.length, 5, r.join("|"));
        assert.strictEqual(r[2], "open", r[0]);
        assert.strictEqual(r[3], "", r[0]);
    }
    const byId = Object.fromEntries(rows().map((r) => [r[0], r[1]]));
    assert.match(byId["G6.2"], /after month 3/);
    assert.match(byId["G6.3"], /after month 3/);
});
