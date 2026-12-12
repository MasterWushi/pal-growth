"use strict";
// `pal-growth proposals validate|can-execute|stamp|due|calibration|band`: deterministic
// checks over proposals/*.md (src/core/proposals.js, spec 53; src/core/growthState.js,
// spec 54) and the calculated measurement noise band (src/core/measureBand.js, spec 55).
// Same rules as the growth_proposals_validate, growth_can_execute,
// growth_profile_stamp, growth_measure_due, growth_calibration, and
// growth_measure_band MCP tools; this is the headless fallback when no MCP session exists.
// band reads site-wide daily rows through the existing AuditHelm client (no new credentials);
// its client/fetch can be injected via run(argv, { audithelmClient, fetchImpl, env, cwd }).
const fs = require("fs");
const path = require("path");
const {
    loadProposalsGuarded, validateProposals, canExecute,
    proposalsDirOf, readProfileConfirmedAt, readStrategyConfirmedAt,
    ProposalsError
} = require("../core/proposals");
const {
    profileStamp, dueForMeasurement, calibration,
    assertListFilesInside, assertStampFilesInside, isMissingProposalsDir
} = require("../core/growthState");
const { createClient, audithelmConfig, resolveClientId } = require("../core/audithelm");
const { measureBand, siteDailyForBand, isValidDate } = require("../core/measureBand");

const USAGE = [
    "Usage:",
    "  pal-growth proposals validate [--json] [--dir <ws>]     Validate proposals/*.md (ids, statuses, types, references, dates)",
    "  pal-growth proposals can-execute <id> [--json] [--dir <ws>]  growth-execute entry gate for one proposal id",
    "  pal-growth proposals stamp [--json] [--dir <ws>]        Profile confirmedAt stamp check",
    "  pal-growth proposals due [--json] [--dir <ws>] [--today YYYY-MM-DD]  Proposals due for measurement",
    "  pal-growth proposals calibration [--json] [--dir <ws>]  Forecast calibration by proposal Type",
    "  pal-growth proposals band [--json] [--dir <ws>] [--client-id <n>] --before <n> --after <n> --before-days <n> --after-days <n> --direction <up|down|unknown> --published <YYYY-MM-DD> [--k <n>] [--weeks <n>] [--min-weeks <n>] [--min-volume <n>]",
    "      Calculated measurement noise band (site-wide daily clicks for the weeks before Published plus a count floor; reads AuditHelm, no new credentials)",
    "",
    "Exit code: 0 when findings are clean, ok is true, the stamp matches, due/calibration ran (a workspace with no proposals directory yet prints a warning and exits 0), or band ran (any verdict, including inconclusive, still exits 0); 1 when findings remain, ok is false, the stamp does not match, or band could not read AuditHelm; 2 on bad usage (including a missing proposals directory for validate/can-execute, an explicit --dir that does not exist, and symlinked files resolving outside the workspace)."
].join("\n");

function parse(argv) {
    const out = { json: false, help: false, dir: undefined, today: undefined, id: undefined, positional: [] };
    const take = (i, flag) => { const v = argv[i]; if (v === undefined || v.startsWith("--")) throw new Error(flag + " requires a value"); return v; };
    const seen = new Set();
    const once = (flag) => { if (seen.has(flag)) throw new Error("Duplicate flag for pal-growth proposals: " + flag); seen.add(flag); };
    for (let i = 0; i < argv.length; i++) {
        const a = argv[i];
        if (a === "--json") out.json = true;
        else if (a === "--help" || a === "-h") out.help = true;
        else if (a === "--dir") { once(a); out.dir = take(++i, a); }
        else if (a.startsWith("--dir=")) { once("--dir"); out.dir = a.slice("--dir=".length); }
        else if (a === "--today") { once(a); out.today = take(++i, a); }
        else if (a.startsWith("--today=")) { once("--today"); out.today = a.slice("--today=".length); }
        else if (a === "--client-id") { once(a); out.clientId = take(++i, a); }
        else if (a.startsWith("--client-id=")) { once("--client-id"); out.clientId = a.slice("--client-id=".length); }
        else if (a === "--before") { once(a); out.before = take(++i, a); }
        else if (a.startsWith("--before=")) { once("--before"); out.before = a.slice("--before=".length); }
        else if (a === "--after") { once(a); out.after = take(++i, a); }
        else if (a.startsWith("--after=")) { once("--after"); out.after = a.slice("--after=".length); }
        else if (a === "--before-days") { once(a); out.beforeDays = take(++i, a); }
        else if (a.startsWith("--before-days=")) { once("--before-days"); out.beforeDays = a.slice("--before-days=".length); }
        else if (a === "--after-days") { once(a); out.afterDays = take(++i, a); }
        else if (a.startsWith("--after-days=")) { once("--after-days"); out.afterDays = a.slice("--after-days=".length); }
        else if (a === "--direction") { once(a); out.direction = take(++i, a); }
        else if (a.startsWith("--direction=")) { once("--direction"); out.direction = a.slice("--direction=".length); }
        else if (a === "--published") { once(a); out.published = take(++i, a); }
        else if (a.startsWith("--published=")) { once("--published"); out.published = a.slice("--published=".length); }
        else if (a === "--min-volume") { once(a); out.minVolume = take(++i, a); }
        else if (a.startsWith("--min-volume=")) { once("--min-volume"); out.minVolume = a.slice("--min-volume=".length); }
        else if (a === "--k") { once(a); out.k = take(++i, a); }
        else if (a.startsWith("--k=")) { once("--k"); out.k = a.slice("--k=".length); }
        else if (a === "--weeks") { once(a); out.weeks = take(++i, a); }
        else if (a.startsWith("--weeks=")) { once("--weeks"); out.weeks = a.slice("--weeks=".length); }
        else if (a === "--min-weeks") { once(a); out.minWeeks = take(++i, a); }
        else if (a.startsWith("--min-weeks=")) { once("--min-weeks"); out.minWeeks = a.slice("--min-weeks=".length); }
        else if (!a.startsWith("-")) out.positional.push(a);
        else throw new Error("Unknown flag for pal-growth proposals: " + a);
    }
    if (out.positional.length) out.id = out.positional[0];
    out.extra = out.positional.slice(1);
    return out;
}

function bandNumber(value, name, opts) {
    const what = opts.integer ? "a positive integer" : (opts.positive ? "a positive number" : "a non-negative number");
    if (value === undefined || String(value).trim() === "") {
        throw new Error(name + " must be " + what + ", got: " + value);
    }
    const n = Number(value);
    const bad = !Number.isFinite(n) ||
        (opts.integer ? !Number.isInteger(n) : false) ||
        (opts.positive ? n <= 0 : n < 0);
    if (bad) {
        throw new Error(name + " must be " + what + ", got: " + value);
    }
    return n;
}

// Validate the band flags. Returns the typed values or throws a usage Error.
// --direction is required (no silent unknown default): the caller must state
// the forecast direction or explicitly pass unknown.
function bandArgs(opts) {
    const required = ["before", "after", "beforeDays", "afterDays", "direction", "published"];
    const flags = { before: "--before", after: "--after", beforeDays: "--before-days", afterDays: "--after-days", direction: "--direction", published: "--published" };
    for (const key of required) {
        if (opts[key] === undefined || String(opts[key]).trim() === "") {
            throw new Error("pal-growth proposals band requires " + flags[key] + " <value>.");
        }
    }
    const direction = String(opts.direction).trim().toLowerCase();
    if (!["up", "down", "unknown"].includes(direction)) {
        throw new Error("--direction must be up, down, or unknown, got: " + opts.direction);
    }
    if (!isValidDate(opts.published)) {
        throw new Error("--published must be a YYYY-MM-DD date, got: " + opts.published);
    }
    const out = {
        before: bandNumber(opts.before, "--before", {}),
        after: bandNumber(opts.after, "--after", {}),
        beforeDays: bandNumber(opts.beforeDays, "--before-days", { integer: true, positive: true }),
        afterDays: bandNumber(opts.afterDays, "--after-days", { integer: true, positive: true }),
        direction,
        published: String(opts.published)
    };
    if (opts.minVolume !== undefined) out.minVolume = bandNumber(opts.minVolume, "--min-volume", {});
    if (opts.k !== undefined) out.k = bandNumber(opts.k, "--k", { positive: true });
    if (opts.weeks !== undefined) out.weeks = bandNumber(opts.weeks, "--weeks", { integer: true, positive: true });
    if (opts.minWeeks !== undefined) out.minWeeks = bandNumber(opts.minWeeks, "--min-weeks", { integer: true, positive: true });
    if (opts.clientId !== undefined) {
        const n = Number(opts.clientId);
        if (!Number.isInteger(n) || n <= 0) throw new Error("--client-id must be a positive integer, got: " + opts.clientId);
        out.clientId = n;
    }
    return out;
}

// Load through the one guarded loader: each proposal file's realpath is
// confirmed inside the workspace and a regular file BEFORE it is opened, so
// a symlinked proposal from outside is refused without being read and a FIFO
// is never opened. A missing directory fails with the same "does not exist
// or cannot be read" text as before (exit 2).
function load(workspaceDir) {
    const dir = proposalsDirOf(workspaceDir);
    let wsReal = null;
    let dirReal = null;
    try { wsReal = fs.realpathSync(workspaceDir); } catch (err) { wsReal = null; }
    try { dirReal = fs.realpathSync(dir); } catch (err) { dirReal = null; }
    if (!dirReal) {
        throw new ProposalsError("Proposals directory does not exist or cannot be read: " + dir + " (ENOENT)");
    }
    return loadProposalsGuarded(dirReal, wsReal);
}

async function run(argv, options = {}) {
    const subcommand = argv[0] && !argv[0].startsWith("-") ? argv[0] : "";
    if (subcommand === "validate" || subcommand === "can-execute" || subcommand === "stamp" || subcommand === "due" || subcommand === "calibration" || subcommand === "band") {
        let opts;
        try { opts = parse(argv.slice(1)); } catch (e) { process.stderr.write(e.message + "\n\n" + USAGE + "\n"); return 2; }
        if (opts.help) { process.stdout.write(USAGE + "\n"); return 0; }
        // band-only flags are bad usage on the file subcommands.
        if (subcommand !== "band" && (opts.before !== undefined || opts.after !== undefined ||
            opts.beforeDays !== undefined || opts.afterDays !== undefined || opts.direction !== undefined ||
            opts.published !== undefined || opts.minVolume !== undefined || opts.k !== undefined ||
            opts.weeks !== undefined || opts.minWeeks !== undefined || opts.clientId !== undefined)) {
            process.stderr.write("pal-growth proposals " + subcommand + " does not take band flags (--before/--after/--before-days/--after-days/--direction/--published/--min-volume/--k/--weeks/--min-weeks/--client-id).\n\n" + USAGE + "\n"); return 2;
        }
        // Arity: validate/stamp/due/calibration/band take no positional; can-execute takes exactly one id.
        if ((subcommand === "validate" || subcommand === "stamp" || subcommand === "due" || subcommand === "calibration" || subcommand === "band") && (opts.extra.length || opts.id)) {
            process.stderr.write("pal-growth proposals " + subcommand + " takes no arguments.\n\n" + USAGE + "\n"); return 2;
        }
        if (opts.today !== undefined && subcommand !== "due") {
            process.stderr.write("pal-growth proposals " + subcommand + " does not take --today (only due does).\n\n" + USAGE + "\n"); return 2;
        }
        if (subcommand === "can-execute" && opts.extra.length) {
            process.stderr.write("pal-growth proposals can-execute takes exactly one proposal id.\n\n" + USAGE + "\n"); return 2;
        }
        const dir = path.resolve(opts.dir || options.cwd || process.cwd());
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
        if (subcommand === "band") {
            let args;
            try { args = bandArgs(opts); } catch (e) {
                process.stderr.write(e.message + "\n\n" + USAGE + "\n");
                return 2;
            }
            const bandOptions = {};
            if (args.minVolume !== undefined) bandOptions.minVolume = args.minVolume;
            if (args.k !== undefined) bandOptions.k = args.k;
            if (args.weeks !== undefined) bandOptions.weeks = args.weeks;
            if (args.minWeeks !== undefined) bandOptions.minWeeks = args.minWeeks;
            let value;
            try {
                const client = options.audithelmClient ||
                    createClient({
                        config: audithelmConfig(options.env || process.env, { workspaceDir: dir }),
                        ...(options.fetchImpl ? { fetchImpl: options.fetchImpl } : {})
                    });
                const clientId = resolveClientId(args.clientId, dir);
                const { rows: siteDaily } = await siteDailyForBand(client, clientId, args.published, bandOptions);
                value = Object.assign({}, measureBand({
                    before: args.before,
                    after: args.after,
                    beforeDays: args.beforeDays,
                    afterDays: args.afterDays,
                    forecastDirection: args.direction,
                    published: args.published,
                    siteDaily,
                    options: bandOptions
                }), { published: args.published, clientId });
            } catch (err) {
                if (err && err.name === "AuditHelmError") {
                    if (opts.json) process.stdout.write(JSON.stringify({ ok: false, error: err.code || "error", message: err.message }, null, 2) + "\n");
                    else process.stderr.write(err.message + "\n");
                    return err.code === "invalid_input" ? 2 : 1;
                }
                if (err instanceof TypeError) {
                    process.stderr.write(err.message + "\n\n" + USAGE + "\n");
                    return 2;
                }
                throw err;
            }
            if (opts.json) process.stdout.write(JSON.stringify(value, null, 2) + "\n");
            else {
                process.stdout.write("Verdict: " + value.verdict + "\n");
                process.stdout.write("Band: " + value.band + "\n");
                process.stdout.write("Change: " + value.change + "\n");
                process.stdout.write("cv: " + value.cv + " (" + value.weeks + " full weeks)\n");
                process.stdout.write("Note: " + value.note + "\n");
            }
            return 0;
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

module.exports = { run, parse, bandArgs, USAGE };
