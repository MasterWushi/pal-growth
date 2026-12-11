"use strict";
// `pal-growth proposals validate|can-execute`: deterministic checks over proposals/*.md
// (src/core/proposals.js, spec 53). Same rules as the growth_proposals_validate and
// growth_can_execute MCP tools; this is the headless fallback when no MCP session exists.
const path = require("path");
const {
    loadProposals, validateProposals, canExecute,
    proposalsDirOf, readProfileConfirmedAt, readStrategyConfirmedAt,
    ProposalsError
} = require("../core/proposals");

const USAGE = [
    "Usage:",
    "  pal-growth proposals validate [--json] [--dir <ws>]     Validate proposals/*.md (ids, statuses, types, references, dates)",
    "  pal-growth proposals can-execute <id> [--json] [--dir <ws>]  growth-execute entry gate for one proposal id",
    "",
    "Exit code: 0 when clean or ok, 1 when findings remain or ok is false; 2 on bad usage."
].join("\n");

function parse(argv) {
    const out = { json: false, help: false, dir: undefined, id: undefined, positional: [] };
    const take = (i, flag) => { const v = argv[i]; if (v === undefined || v.startsWith("--")) throw new Error(flag + " requires a value"); return v; };
    for (let i = 0; i < argv.length; i++) {
        const a = argv[i];
        if (a === "--json") out.json = true;
        else if (a === "--help" || a === "-h") out.help = true;
        else if (a === "--dir") out.dir = take(++i, a);
        else if (a.startsWith("--dir=")) out.dir = a.slice("--dir=".length);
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
    if (subcommand === "validate" || subcommand === "can-execute") {
        let opts;
        try { opts = parse(argv.slice(1)); } catch (e) { process.stderr.write(e.message + "\n\n" + USAGE + "\n"); return 2; }
        if (opts.help) { process.stdout.write(USAGE + "\n"); return 0; }
        // Arity: validate takes no positional; can-execute takes exactly one id.
        if (subcommand === "validate" && (opts.extra.length || opts.id)) {
            process.stderr.write("pal-growth proposals validate takes no arguments.\n\n" + USAGE + "\n"); return 2;
        }
        if (subcommand === "can-execute" && opts.extra.length) {
            process.stderr.write("pal-growth proposals can-execute takes exactly one proposal id.\n\n" + USAGE + "\n"); return 2;
        }
        const dir = path.resolve(opts.dir || process.cwd());
        let list;
        try {
            list = load(dir);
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
