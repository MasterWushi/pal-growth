"use strict";
// `pal-growth seo <check>`: one entry for pal-growth's SEO tools. lint, schema, drift, and agentic run
// offline on local source (src/core/seoLocal.js, same as MCP pal_seo_check); `seo audit` is the
// rendered-page audit (`pal-growth seo-audit`, MCP pal_seo_audit). `seo reach` is the only check that
// uses the network (src/core/seoReach.js: bot access, redirect variants, certificate expiry);
// `seo indexnow` posts owner-approved production URLs to IndexNow (external write).
// `seo depth` builds the click-depth graph from local pages.
const path = require("path");
const { runLocalSeo, formatLocalSeo, CHECKS, DEFAULT_BASELINE } = require("../core/seoLocal");
const { runReach, clickDepth, formatReach } = require("../core/seoReach");

const USAGE = [
    "Usage:",
    "  pal-growth seo lint    [--domain <host>] [--json] [--dir <ws>]   Head tags, headings, img alt, canonicals, internal links",
    "  pal-growth seo schema  [--json] [--dir <ws>]                     JSON-LD syntax and Organization/SoftwareApplication/FAQPage/BreadcrumbList fields",
    "  pal-growth seo drift   --snapshot|--diff [--baseline <file>] [--json] [--dir <ws>]",
    "                      Write or compare the SEO baseline (default " + DEFAULT_BASELINE + ")",
    "  pal-growth seo agentic [--json] [--dir <ws>]                     robots.txt AI crawlers, llms.txt, 404 / catch-all routing",
    "  pal-growth seo reach   --origin <url> [--path <p>]... [--json]  Bot access, redirect variants, certificate expiry (network; max 60 requests, 1/s)",
    "  pal-growth seo depth   [--domain <host>] [--json] [--dir <ws>]   Click depth and orphan pages from local pages (no network)",
    "  pal-growth seo indexnow --urls <file|list> [--dry-run] [--json] [--dir <ws>]  Submit changed production URLs to IndexNow (owner-approved; needs .palsync/indexnow.json)",
    "  pal-growth seo audit   [--release-lock] [--no-lighthouse] [--json] [--dir <ws>]  Rendered-page audit of the last push + advisory Lighthouse (same as seo-audit)",
    "",
    "Exit code: 1 when a check reports an error, or when drift --diff finds changes; 2 on bad usage."
].join("\n");

function parse(argv) {
    const out = { json: false, help: false, mode: undefined, dir: undefined, domain: undefined, baseline: undefined, origin: undefined, paths: [], urls: undefined, dryRun: false };
    const take = (i, flag) => { const v = argv[i]; if (v === undefined || v.startsWith("--")) throw new Error(flag + " requires a value"); return v; };
    for (let i = 0; i < argv.length; i++) {
        const a = argv[i];
        if (a === "--json") out.json = true;
        else if (a === "--help" || a === "-h") out.help = true;
        else if (a === "--snapshot") out.mode = "snapshot";
        else if (a === "--diff") out.mode = "diff";
        else if (a === "--dir") out.dir = take(++i, a);
        else if (a === "--domain") out.domain = take(++i, a);
        else if (a === "--baseline") out.baseline = take(++i, a);
        else if (a === "--origin") out.origin = take(++i, a);
        else if (a === "--urls") out.urls = take(++i, a);
        else if (a === "--dry-run") out.dryRun = true;
        else if (a === "--path") out.paths.push(take(++i, a));
        else if (/^--path=/.test(a)) out.paths.push(a.slice(7));
        else if (/^--(dir|domain|baseline|origin|urls)=/.test(a)) out[a.slice(2, a.indexOf("="))] = a.slice(a.indexOf("=") + 1);
        else throw new Error("Unknown flag for pal-growth seo: " + a);
    }
    return out;
}

async function run(argv) {
    const check = argv[0] && !argv[0].startsWith("-") ? argv[0] : "";
    if (check === "audit") return require("./seoAuditCommand").run(argv.slice(1));
    let opts;
    try { opts = parse(argv.slice(check ? 1 : 0)); } catch (e) { process.stderr.write(e.message + "\n\n" + USAGE + "\n"); return 2; }
    if (!opts.help && (check === "reach" || check === "depth" || check === "indexnow")) return runNetworkish(check, opts);
    if (opts.help || !CHECKS.includes(check)) {
        if (check) process.stderr.write("Unknown seo check: " + check + "\n\n");
        process.stdout.write(USAGE + "\n");
        return opts.help ? 0 : 2;
    }
    if (check === "drift" && !opts.mode) { process.stderr.write("seo drift needs --snapshot or --diff.\n\n" + USAGE + "\n"); return 2; }
    const dir = path.resolve(opts.dir || process.cwd());
    const result = runLocalSeo(check, dir, { mode: opts.mode, domain: opts.domain, baseline: opts.baseline });
    process.stdout.write((opts.json ? JSON.stringify(result, null, 2) : formatLocalSeo(result)) + "\n");
    if ((result.errors || 0) > 0) return 1;
    return check === "drift" && result.mode === "diff" && result.drift > 0 ? 1 : 0;
}

async function runNetworkish(check, opts) {
    let result;
    if (check === "indexnow") {
        if (!opts.urls) { process.stderr.write("seo indexnow needs --urls <file|list>.\n\n" + USAGE + "\n"); return 2; }
        try { result = await require("../core/indexNow").run(path.resolve(opts.dir || process.cwd()), { urls: opts.urls, dryRun: opts.dryRun }); }
        catch (e) { process.stderr.write(e.message + "\n"); return 1; }
        process.stdout.write((opts.json ? JSON.stringify(result, null, 2) : (result.status ? "HTTP " + result.status + ": " : "") + result.message) + "\n");
        return result.ok ? 0 : 1;
    }
    if (check === "reach") {
        if (!opts.origin) { process.stderr.write("seo reach needs --origin <url>.\n\n" + USAGE + "\n"); return 2; }
        if (opts.paths.some(p => !p.startsWith("/"))) { process.stderr.write("--path must start with /.\n"); return 2; }
        result = await runReach(opts.origin, { paths: opts.paths });
    } else {
        result = clickDepth(path.resolve(opts.dir || process.cwd()), { domain: opts.domain });
    }
    process.stdout.write((opts.json ? JSON.stringify(result, null, 2) : formatReach(result)) + "\n");
    return (result.errors || 0) > 0 ? 1 : 0;
}

module.exports = { run, parse, USAGE };
