#!/usr/bin/env node
"use strict";
// pal-growth — the CLI face of the pal-growth MCP server tools. Four subcommands:
//   pal-growth seo <lint|schema|drift|agentic|audit>   offline source checks + rendered audit
//   pal-growth seo-audit                                rendered audit of the last push
//   pal-growth audithelm <subcommand>                   AuditHelm API bridge
//   pal-growth proposals <validate|can-execute|stamp|due|calibration|band>  proposals/*.md checks + measurement band
// The installer registers pal-growth-mcp with the agent; these commands are the headless
// fallback when no MCP session exists.
const pkg = require("../package.json");

const SUBCOMMANDS = ["seo", "seo-audit", "audithelm", "proposals"];

function topLevelHelp() {
    return "pal-growth — growth and SEO tools for PalBuilder pals\n\n" +
        "  pal-growth seo <lint|schema|drift|agentic|audit> [--json] [--dir <ws>]   Offline SEO checks on local source; audit = rendered page\n" +
        "  pal-growth seo-audit [--release-lock] [--no-lighthouse] [--json] [--dir <ws>]  Rendered-page audit + advisory Lighthouse\n" +
        "  pal-growth audithelm <subcommand> [--json]    AuditHelm API bridge (pal-growth audithelm --help)\n" +
        "  pal-growth proposals <validate|can-execute|stamp|due|calibration|band> [--json] [--dir <ws>] [--today YYYY-MM-DD]  proposals/*.md checks + measurement band (pal-growth proposals --help)\n" +
        "  pal-growth --version                          Print the build\n";
}

async function main(argv) {
    if (argv.includes("--version") || argv.includes("-v")) {
        process.stdout.write("pal-growth " + pkg.version + "\n");
        return 0;
    }

    const subcmd = argv[0] && !argv[0].startsWith("-") ? argv[0].replace(/_/g, "-") : undefined;

    // Top-level help only when no subcommand is present. With a subcommand, --help belongs to
    // that command (`pal-growth audithelm --help` must print the audithelm usage).
    const wantsHelp = argv.includes("--help") || argv.includes("-h");
    if (argv[0] === "help" || (wantsHelp && !subcmd)) {
        process.stdout.write(topLevelHelp());
        return 0;
    }

    if (!subcmd || !SUBCOMMANDS.includes(subcmd)) {
        process.stderr.write("pal-growth: unknown subcommand '" + (argv[0] || "") + "'. Valid: " + SUBCOMMANDS.join(", ") + ", help.\n");
        return 1;
    }

    try {
        if (subcmd === "seo") return await require("../src/cli/seoCommand").run(argv.slice(1));
        if (subcmd === "seo-audit") return await require("../src/cli/seoAuditCommand").run(argv.slice(1));
        if (subcmd === "proposals") return await require("../src/cli/proposalsCommand").run(argv.slice(1));
        return await require("../src/cli/audithelmCommand").run(argv.slice(1));
    } catch (err) {
        process.stderr.write("pal-growth " + subcmd + " failed: " + (err && err.message ? err.message : err) + "\n");
        return 1;
    }
}

// process.exitCode, not process.exit: a large piped stdout must flush before the process ends.
main(process.argv.slice(2)).then(
    code => { process.exitCode = code; },
    err => {
        process.stderr.write("pal-growth failed: " + (err && err.message ? err.message : err) + "\n");
        process.exitCode = 1;
    }
);
