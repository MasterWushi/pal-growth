"use strict";
// `pal-growth proposals validate|can-execute|stamp|due|calibration`: deterministic
// checks over proposals/*.md (src/core/proposals.js, spec 53; src/core/growthState.js,
// spec 54). Same rules as the growth_proposals_validate, growth_can_execute,
// growth_profile_stamp, growth_measure_due, and growth_calibration MCP tools; this
// is the headless fallback when no MCP session exists.
const fs = require("fs");
const path = require("path");
const {
    loadProposals, validateProposals, canExecute,
    proposalsDirOf, readProfileConfirmedAt, readStrategyConfirmedAt,
    ProposalsError
} = require("../core/proposals");
const {
    profileStamp, dueForMeasurement, calibration,
    assertListFilesInside, assertStampFilesInside, isMissingProposalsDir
} = require("../core/growthState");

const USAGE = [
    "Usage:",
    "  pal-growth proposals validate [--json] [--dir <ws>]     Validate proposals/*.md (ids, statuses, types, references, dates)",
    "  pal-growth proposals can-execute <id> [--json] [--dir <ws>]  growth-execute entry gate for one proposal id",
    "  pal-growth proposals stamp [--json] [--dir <ws>]        Profile confirmedAt stamp check",
    "  pal-growth proposals due [--json] [--dir <ws>] [--today YYYY-MM-DD]  Proposals due for measurement",
    "  pal-growth proposals calibration [--json] [--dir <ws>]  Forecast calibration by proposal Type",
    "",
    "Exit code: 0 when findings are clean, ok is true, the stamp matches, or due/calibration ran (a workspace with no proposals directory yet prints a warning and exits 0); 1 when findings remain, ok is false, or the stamp does not match; 2 on bad usage (including a missing proposals directory for validate/can-execute, an explicit --dir that does not exist, and symlinked files resolving outside the workspace)."
].join("\n");

function parse(argv) {
    const out = { json: false, help: false, dir: undefined, today: undefined, id: undefined, positional: [] };
    const take = (i, flag) => { const v = argv[i]; if (v === undefined || v.startsWith("--")) throw new Error(flag + " requires a value"); return v; };
    for (let i = 0; i < argv.length; i++) {
        const a = argv[i];
        if (a === "--json") out.json = true;
        else if (a === "--help" || a === "-h") out.help = true;
        else if (a === "--dir") out.dir = take(++i, a);
        else if (a.startsWith("--dir=")) out.dir = a.slice("--dir=".length);
        else if (a === "--today") out.today = take(++i, a);
        else if (a.startsWith("--today=")) out.today = a.slice("--today=".length);
        else if (!a.startsWith("-")) out.positional.push(a);
        else throw new Error("Unknown flag for pal-growth proposals: " + a);
    }
    if (out.positional.length) out.id = out.positional[0];
    out.extra = out.positional.slice(1);
    return out;
}

function load(workspaceDir) {
    return loadProposals(proposalsDirOf(workspaceDir));
}

async function run(argv) {
    const subcommand = argv[0] && !argv[0].startsWith("-") ? argv[0] : "";
    if (subcommand === "validate" || subcommand === "can-execute" || subcommand === "stamp" || subcommand === "due" || subcommand === "calibration") {
        let opts;
        try { opts = parse(argv.slice(1)); } catch (e) { process.stderr.write(e.message + "\n\n" + USAGE + "\n"); return 2; }
        if (opts.help) { process.stdout.write(USAGE + "\n"); return 0; }
        // Arity: validate/stamp/due/calibration take no positional; can-execute takes exactly one id.
        if ((subcommand === "validate" || subcommand === "stamp" || subcommand === "due" || subcommand === "calibration") && (opts.extra.length || opts.id)) {
            process.stderr.write("pal-growth proposals " + subcommand + " takes no arguments.\n\n" + USAGE + "\n"); return 2;
        }
        if (opts.today !== undefined && subcommand !== "due") {
            process.stderr.write("pal-growth proposals " + subcommand + " does not take --today (only due does).\n\n" + USAGE + "\n"); return 2;
        }
        if (subcommand === "can-execute" && opts.extra.length) {
            process.stderr.write("pal-growth proposals can-execute takes exactly one proposal id.\n\n" + USAGE + "\n"); return 2;
        }
        const dir = path.resolve(opts.dir || process.cwd());
        // An explicit --dir that does not exist is a usage error for every
        // subcommand (never a silent fallback to the current directory).
        if (opts.dir) {
            let dirOk = false;
            try { dirOk = fs.statSync(dir).isDirectory(); } catch (err) { dirOk = false; }
            if (!dirOk) {
                process.stderr.write("Proposals dir does not exist: " + dir + "\n\n" + USAGE + "\n");
                return 2;
            }
        }
        if (subcommand === "stamp") {
            let stamp;
            try {
                assertStampFilesInside(dir);
                stamp = profileStamp(dir);
            } catch (err) {
                if (err instanceof ProposalsError) { process.stderr.write(err.message + "\n\n" + USAGE + "\n"); return 2; }
                throw err;
            }
            if (opts.json) process.stdout.write(JSON.stringify(stamp, null, 2) + "\n");
            else if (stamp.match) process.stdout.write("match: Profile confirmedAt " + stamp.profileConfirmedAt + " matches STRATEGY.md.\n");
            else process.stdout.write("blocked: " + stamp.reason + "\n");
            return stamp.match ? 0 : 1;
        }
        // due/calibration tolerate a missing proposals directory (fresh
        // workspace: empty result plus a warning, exit 0); validate and
        // can-execute keep it an error (exit 2).
        if (subcommand === "due") {
            let result;
            try {
                result = dueForMeasurement(dir, opts.today);
            } catch (err) {
                if (err instanceof ProposalsError) { process.stderr.write(err.message + "\n\n" + USAGE + "\n"); return 2; }
                throw err;
            }
            if (opts.json) process.stdout.write(JSON.stringify(result, null, 2) + "\n");
            else {
                for (const w of result.warnings || []) process.stdout.write("warning: " + w.message + "\n");
                if (result.due.length) process.stdout.write(result.due.length + " proposals due for measurement: " + result.due.join(", ") + ". Run /growth-measure.\n");
                else process.stdout.write("0 proposals due for measurement.\n");
            }
            return 0;
        }
        if (subcommand === "calibration") {
            let result;
            try {
                result = calibration(dir);
            } catch (err) {
                if (err instanceof ProposalsError) { process.stderr.write(err.message + "\n\n" + USAGE + "\n"); return 2; }
                throw err;
            }
            if (opts.json) process.stdout.write(JSON.stringify(result, null, 2) + "\n");
            else {
                for (const w of result.warnings || []) process.stdout.write("warning: " + w.message + "\n");
                const byType = result.byType || {};
                const types = Object.keys(byType);
                if (!types.length) process.stdout.write("No calibration data.\n");
                else for (const type of types) {
                    const c = byType[type];
                    process.stdout.write(type + ": " + c.accurate + "/" + c.measured + " forecasts accurate (adjust " + c.adjust + ", source " + c.source + ")\n");
                }
            }
            return 0;
        }
        let list;
        try {
            list = load(dir);
            // Symlinked proposal files must resolve inside the workspace too.
            assertListFilesInside(dir, list);
            assertStampFilesInside(dir);
        } catch (err) {
            if (err instanceof ProposalsError) { process.stderr.write(err.message + "\n\n" + USAGE + "\n"); return 2; }
            throw err;
        }
        if (subcommand === "validate") {
            const findings = validateProposals(list);
            const result = { ok: findings.length === 0, checked: list.length, findings };
            if (opts.json) process.stdout.write(JSON.stringify(result, null, 2) + "\n");
            else if (findings.length) {
                for (const f of findings) {
                    process.stdout.write((f.file ? f.file + ": " : "") + (f.id ? "[" + f.id + "] " : "") + "(" + f.rule + ") " + f.message + "\n");
                }
            } else {
                process.stdout.write("No proposal findings (" + list.length + " checked).\n");
            }
            return findings.length ? 1 : 0;
        }
        const id = opts.id || "";
        if (!id) { process.stderr.write("pal-growth proposals can-execute needs a proposal id (NNN).\n\n" + USAGE + "\n"); return 2; }
        const result = canExecute(list, id,
            readProfileConfirmedAt(dir), readStrategyConfirmedAt(dir));
        if (opts.json) process.stdout.write(JSON.stringify(result, null, 2) + "\n");
        else if (result.ok) process.stdout.write("ok: proposal " + id + " can execute.\n");
        else for (const reason of result.reasons) process.stdout.write("blocked: " + reason + "\n");
        return result.ok ? 0 : 1;
    }
    if (!subcommand || argv.includes("--help") || argv.includes("-h")) {
        process.stdout.write(USAGE + "\n");
        return subcommand ? 2 : 0;
    }
    process.stderr.write("Unknown proposals subcommand: " + subcommand + "\n\n" + USAGE + "\n");
    return 2;
}

module.exports = { run, parse, USAGE };
