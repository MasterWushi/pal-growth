"use strict";
// `pal-growth seo-audit`: rendered-page SEO audit of the LAST PUSHED pal, plus advisory
// Lighthouse. Same tool and semantics as the pal_seo_audit MCP tool; the workspace context
// comes from palsync (the pal login/lock plumbing lives there, not in pal-growth).
const path = require("path");
const { buildContext } = require("palsync/src/mcp/context");
const lock = require("palsync/src/core/lock");
const { SEO_TOOLS } = require("../mcp/seoTools");

const USAGE = [
    "Usage:",
    "  pal-growth seo-audit [--release-lock] [--no-lighthouse] [--json] [--dir <ws>]",
    "                                                               On-page SEO audit of a WEB pal's rendered page (+ advisory Lighthouse)",
    "",
    "The shared Webstart lock stays held by default: palsync's MCP server for the same user may",
    "hold it too, and releasing it would leave palsync's cached grant stale. --release-lock",
    "releases it explicitly (only safe when no palsync MCP session is running).",
    "Lighthouse is advisory: its warnings never change the exit code.",
    "Exit code: 0 when the audit ran with no SEO errors, 1 otherwise; 2 on bad usage."
].join("\n");

function parseFlags(argv) {
    const flags = { releaseLock: false, dir: undefined, help: false, json: false, lighthouse: true };
    for (let i = 0; i < argv.length; i++) {
        const a = argv[i];
        // --keep-lock is accepted as a compatibility no-op: keeping the lock is the default.
        if (a === "--keep-lock") flags.releaseLock = false;
        else if (a === "--release-lock") flags.releaseLock = true;
        else if (a === "--no-lighthouse") flags.lighthouse = false;
        else if (a === "--json") flags.json = true;
        else if (a === "--help" || a === "-h") flags.help = true;
        else if (a === "--dir") { flags.dir = argv[++i]; if (!flags.dir) throw new Error("--dir requires a value"); }
        else if (a.startsWith("--dir=")) flags.dir = a.slice("--dir=".length);
        else throw new Error("Unknown flag for pal-growth seo-audit: " + a);
    }
    return flags;
}

// The one-shot command leaves the shared Webstart lock held by default: palsync's MCP server for
// the same user may hold it too, and a release here would leave palsync's cached grant stale.
// --release-lock releases explicitly, only safe when no palsync MCP session is running.
function shouldRelease(flags, ctx) {
    return !!(flags && flags.releaseLock === true && ctx && ctx.session && ctx.session.lockInfo);
}

async function releaseLock(ctx) {
    try { await lock.releaseByGuid(ctx.session, ctx.record.palGuid); } catch (e) { /* own next session reclaims */ }
}

async function buildCliContext(dir) {
    try {
        // acquireLock:false — no session lifecycle here; the audit's preview plumbing manages
        // its own lock.
        return await buildContext(dir, { acquireLock: false, log: (m) => process.stderr.write("[pal-growth] " + m + "\n") });
    } catch (e) {
        if (e && e.code === "ENOENT") {
            throw new Error(
                "No .palsync.json found in " + dir + " — this isn't a palsync workspace yet.\n" +
                "Run `palsync` once to log in and set it up, or point at the workspace with --dir."
            );
        }
        throw e;
    }
}

async function run(argv) {
    let flags;
    try { flags = parseFlags(argv); } catch (e) { process.stderr.write(e.message + "\n\n" + USAGE + "\n"); return 2; }
    if (flags.help) { process.stdout.write(USAGE + "\n"); return 0; }
    const dir = path.resolve(flags.dir || process.cwd());
    let ctx;
    try { ctx = await buildCliContext(dir); }
    catch (e) { process.stderr.write("pal-growth seo-audit: " + (e && e.message ? e.message : e) + "\n"); return 1; }
    // --json keeps stdout machine-readable: no banner, only the JSON object.
    if (!flags.json) console.log("pal-growth seo-audit — " + ctx.record.palName + " @ " + ctx.record.cloudUrl + "\n");

    const tool = SEO_TOOLS.find(t => t.name === "pal_seo_audit");
    const res = await tool.run(ctx, { lighthouse: flags.lighthouse });
    if (flags.json) {
        // --json: one JSON object on stdout (the tool result without the text message).
        const { message, ...fields } = res;
        console.log(JSON.stringify(fields, null, 2));
    } else console.log(res.message);
    if (shouldRelease(flags, ctx)) await releaseLock(ctx);
    return res.audited && res.errors === 0 ? 0 : 1;
}

module.exports = { run, parseFlags, shouldRelease, USAGE };
