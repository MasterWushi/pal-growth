"use strict";
// The MCP `pal_seo_check` boundary: an agent supplies `baseline`, so a drift snapshot must stay
// inside the workspace's .palsync/ directory. The core check is also tested in seoLocal.test.js.
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const { tmpWorkspace } = require("./helpers");
const { SEO_TOOLS } = require("../src/mcp/seoTools");

const tool = SEO_TOOLS.find(t => t.name === "pal_seo_check");
const PAGE = "<!doctype html><html lang='en'><head><title>Acme home</title>" +
    "<meta name='description' content='Acme audits B2B sites for SEO problems and ranks every fix.'>" +
    "<link rel='canonical' href='https://acme.test/'></head><body><h1>Home</h1></body></html>";

function site(files = {}) {
    return tmpWorkspace(Object.assign({ "pages/index.html": PAGE }, files));
}

test("pal_seo_check drift: a baseline outside .palsync/ is rejected and nothing is written", async () => {
    const dir = site();
    const outside = path.join(dir, "..", "escape-" + process.pid + ".json");
    try {
        const res = await tool.run({ workspaceDir: dir }, { check: "drift", mode: "snapshot", baseline: "../escape-" + process.pid + ".json" });
        assert.equal(res.errors, 1);
        assert.ok(res.findings.some(f => f.rule === "baselinePath" && f.severity === "error"), JSON.stringify(res.findings));
        assert.equal(fs.existsSync(outside), false, "a rejected snapshot must not write outside the workspace");
    } finally { fs.rmSync(dir, { recursive: true, force: true }); fs.rmSync(outside, { force: true }); }
});

test("pal_seo_check drift: a baseline under .palsync/ still snapshots and diffs", async () => {
    const dir = site();
    try {
        const snap = await tool.run({ workspaceDir: dir }, { check: "drift", mode: "snapshot", baseline: ".palsync/custom-baseline.json" });
        assert.equal(snap.errors, 0, JSON.stringify(snap.findings));
        assert.ok(fs.existsSync(path.join(dir, ".palsync", "custom-baseline.json")));
        const diff = await tool.run({ workspaceDir: dir }, { check: "drift", mode: "diff", baseline: ".palsync/custom-baseline.json" });
        assert.equal(diff.errors, 0, JSON.stringify(diff.findings));
        assert.equal(diff.drift, 0);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
