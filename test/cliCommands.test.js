"use strict";
// The `pal-growth` CLI face (bin/pal-growth.js + src/cli/*): subcommand help forwarding,
// `seo audit` → `seo-audit` argument passing, the shared-lock release opt-in, and stdout that
// survives large piped output (process.exitCode, not process.exit).
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { tmpWorkspace } = require("./helpers");
const { parseFlags, shouldRelease } = require("../src/cli/seoAuditCommand");

const CLI = path.resolve(__dirname, "..", "bin", "pal-growth.js");

function runCli(args, options = {}) {
    return spawnSync(process.execPath, [CLI].concat(args), { encoding: "utf8", maxBuffer: 32 * 1024 * 1024, ...options });
}

test("cli: `seo audit --help` forwards to the seo-audit usage instead of failing on argv", () => {
    const run = runCli(["seo", "audit", "--help"]);
    assert.equal(run.status, 0, run.stderr);
    assert.match(run.stdout, /pal-growth seo-audit/);
    assert.doesNotMatch(run.stderr, /Unknown flag/);
});

test("cli: `seo-audit --help` prints the same usage", () => {
    const run = runCli(["seo-audit", "--help"]);
    assert.equal(run.status, 0, run.stderr);
    assert.match(run.stdout, /pal-growth seo-audit/);
});

test("cli: `seo audit` rejects its own bad flag as a seo-audit flag, not a single character", () => {
    const run = runCli(["seo", "audit", "--bogus"]);
    assert.equal(run.status, 2, run.stderr);
    assert.match(run.stderr, /Unknown flag for pal-growth seo-audit: --bogus/);
    assert.doesNotMatch(run.stderr, /: s\b/);
});

test("cli: top-level --help, seo --help, and audithelm --help each print their own usage", () => {
    const top = runCli(["--help"]);
    assert.equal(top.status, 0, top.stderr);
    assert.match(top.stdout, /pal-growth — growth and SEO tools for PalBuilder pals/);

    const seo = runCli(["seo", "--help"]);
    assert.equal(seo.status, 0, seo.stderr);
    assert.match(seo.stdout, /pal-growth seo lint/);

    const audithelm = runCli(["audithelm", "--help"]);
    assert.equal(audithelm.status, 0, audithelm.stderr);
    assert.match(audithelm.stdout, /pal-growth audithelm login/);
});

test("cli: seo-audit keeps the shared lock unless --release-lock is given", () => {
    assert.equal(parseFlags([]).releaseLock, false, "the one-shot command must not release by default");
    assert.equal(parseFlags(["--keep-lock"]).releaseLock, false, "--keep-lock stays a no-op");
    assert.equal(parseFlags(["--release-lock"]).releaseLock, true);
    assert.equal(shouldRelease({ releaseLock: false }, { session: { lockInfo: {} } }), false);
    assert.equal(shouldRelease({ releaseLock: true }, { session: {} }), false, "nothing to release without a grant");
    assert.equal(shouldRelease({ releaseLock: true }, { session: { lockInfo: {} } }), true);
});

test("cli: large piped JSON output is complete (no truncation by process.exit)", () => {
    const files = {};
    const route = "<!doctype html><html lang='en'><head><title>Acme home " + "long ".repeat(20) + "</title>" +
        "<meta name='description' content='" + "Acme audits B2B sites. ".repeat(5) + "'></head><body><h1>Home</h1></body></html>";
    for (let i = 0; i < 600; i++) files["pages/page-" + i + ".html"] = route;
    const dir = tmpWorkspace(files);
    try {
        const run = runCli(["seo", "lint", "--json", "--dir", dir]);
        assert.equal(run.status, 0, run.stderr);
        const parsed = JSON.parse(run.stdout);
        assert.equal(parsed.pages, 600, "every page must appear in the piped JSON");
        assert.ok(run.stdout.length > 128 * 1024, "the fixture must exceed a pipe buffer to prove the flush: " + run.stdout.length);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
