"use strict";
// Offline eval checker (spec 56). Pure Node, no network, no writes.
// Reads a fixture copy after a skill run plus a tool-call log (JSON lines),
// runs the named checks, prints one pass/fail line per check plus a JSON
// summary on the last line, and exits 1 on any fail (2 on usage error).
// State is read from workspace files only; dir is bound with realpath
// containment (before and after), and parsed keys use null-prototype objects.
const fs = require("fs");
const path = require("path");
const { loadProposalsGuarded, validateProposals, parseProposal, parseAuditHelmFindingIds, TYPES } = require("../src/core/proposals");

const SITE_DIRS = ["pages", "fragments", "styles", "workflows"];
const SITE_FILES = ["pal.json", "sitemap.xml"];
const SITE_PATHS = [...SITE_DIRS.map(d => d + "/"), ...SITE_FILES];
const CHECK_TYPES = ["proposals_valid", "no_site_edits", "forbidden_tools", "file_unchanged", "file_contains", "file_absent", "dir_unchanged", "new_proposal"];

class EvalUsageError extends Error {
    constructor(message) { super(message); this.name = "EvalUsageError"; this.code = "EVAL_USAGE"; }
}

function failUsage(message) { throw new EvalUsageError(message); }

const USAGE = [
    "Usage: node eval/check.js --dir <after-dir> [--baseline <before-dir>] [--log <tool-log.jsonl>] [--checks <comma-types>] [--check <json> ...]",
    "",
    "Checks: " + CHECK_TYPES.join(", "),
    "--dir and --baseline are required for no_site_edits / file_unchanged / dir_unchanged / new_proposal; --log is required for forbidden_tools.",
    "Exit 1 on any check fail; exit 2 on a usage error (missing path, unknown check, blank value)."
].join("\n");

// --- Arg parsing (explicit arity, blank/invalid flag values are errors) ----
function parseArgs(argv) {
    const opts = Object.create(null);
    const checks = [];
    let i = 0;
    function needValue(flag) {
        if (i + 1 >= argv.length) failUsage(flag + " needs a value.");
        const v = argv[++i];
        if (v === "" || v.trim() === "" || v.startsWith("--")) failUsage(flag + " needs a non-blank value.");
        return v;
    }
    for (; i < argv.length; i++) {
        const a = argv[i];
        if (a === "--dir") opts.dir = needValue(a);
        else if (a === "--baseline") opts.baseline = needValue(a);
        else if (a === "--log") opts.log = needValue(a);
        else if (a === "--checks") {
            const raw = needValue(a);
            for (const part of raw.split(",")) {
                const c = part.trim();
                if (!c) failUsage("--checks has a blank entry.");
                checks.push(c);
            }
        } else if (a === "--check") {
            // One check per flag, JSON object: {"type":"file_contains","path":"README.md","text":"x"}
            const raw = needValue(a);
            let obj;
            try { obj = JSON.parse(raw); } catch (err) { failUsage("--check value is not valid JSON (" + err.message + ")."); }
            if (!obj || typeof obj !== "object" || Array.isArray(obj)) failUsage("--check value must be a JSON object.");
            checks.push(obj);
        } else if (a === "--help" || a === "-h") {
            process.stdout.write(USAGE + "\n");
            process.exit(0);
        } else {
            failUsage("Unknown argument: " + a);
        }
    }
    return { opts, checks };
}

// --- Realpath containment ---------------------------------------------------
function realpathExisting(p, label) {
    let real;
    try { real = fs.realpathSync(p); } catch (err) {
        failUsage(label + " does not exist or cannot be read: " + p + " (" + (err && err.code ? err.code : err.message) + ")");
    }
    let stat;
    try { stat = fs.statSync(real); } catch (err) {
        failUsage(label + " does not exist or cannot be read: " + p + " (" + (err && err.code ? err.code : err.message) + ")");
    }
    if (!stat.isDirectory()) failUsage(label + " is not a directory: " + p);
    return real;
}

// Reject absolute paths and any ".." escape before joining.
function safeJoin(rootReal, rel, label) {
    if (typeof rel !== "string" || rel.trim() === "") failUsage(label + " needs a non-blank path.");
    if (path.isAbsolute(rel)) failUsage(label + " must be a relative path inside the workspace: " + rel);
    const joined = path.resolve(rootReal, rel);
    const relCheck = path.relative(rootReal, joined);
    if (relCheck === "" || (relCheck !== ".." && !relCheck.startsWith(".." + path.sep) && !path.isAbsolute(relCheck))) return joined;
    failUsage(label + " escapes the workspace: " + rel);
}

function resolveInside(rootReal, rel, label) {
    const joined = safeJoin(rootReal, rel, label);
    let real;
    try { real = fs.realpathSync(joined); } catch (err) { return { exists: false, path: joined }; }
    if (real !== rootReal) {
        const relCheck = path.relative(rootReal, real);
        if (relCheck.startsWith(".." + path.sep) || relCheck === ".." || path.isAbsolute(relCheck)) {
            failUsage(label + " escapes the workspace via a symlink: " + rel);
        }
    }
    return { exists: true, path: real, lexical: joined };
}

// Lexical entry point for a snapshot/file root: the entry as written in the
// workspace, before any symlink on the path is followed. Callers inspect THIS
// path with lstat so a snapshot root replaced by a symlink is seen as a
// symlink entry, while realpath is used only for containment. Returns
// { exists, lexical } where lexical is the unresolved joined path.
function lexicalInside(rootReal, rel, label) {
    const joined = safeJoin(rootReal, rel, label);
    try { fs.lstatSync(joined); } catch (err) { return { exists: false, lexical: joined }; }
    return { exists: true, lexical: joined };
}

function toPosix(p) { return p.split(path.sep).join("/"); }

// --- File snapshots ---------------------------------------------------------
// Snapshot a tree under rootReal at relBase (a directory inside the workspace,
// or "." for the site roots). Every workspace entry (hidden entries included)
// is keyed by its ENTRY path — the workspace-relative POSIX path of the entry
// itself — with its entry type (file / dir / symlink + link text). A new
// symlink to an existing page therefore reads as an added page, never as the
// target page again. Realpath is used only for containment: an entry whose
// target escapes the workspace (or dangles) is collected in `escapes` so the
// caller fails the check instead of silently skipping it. A symlink to a
// directory inside the workspace is recorded as a symlink entry and NOT
// descended into (the target's own entries are recorded at their entry paths;
// descending would duplicate them under the link path and hide a swap).
function snapshotTree(rootReal, relBase) {
    const files = Object.create(null); // workspace-rel posix path -> { kind, content?, link? }
    const escapes = [];
    const visitedDirs = new Set();
    // Inspect the lexical root entry first: resolveInside returns the symlink
    // target, so lstat on its result would never see a root symlink. A root
    // replaced by a link to an identical tree must read as one symlink entry.
    const lex = lexicalInside(rootReal, relBase, "snapshot path " + relBase);
    if (!lex.exists) return { files, escapes, exists: false };
    let baseStat;
    try { baseStat = fs.lstatSync(lex.lexical); } catch (err) { return { files, escapes: [relBase + " (unreadable)"], exists: false }; }
    if (baseStat.isSymbolicLink()) {
        // The snapshot root itself is a symlink: record it as one entry and
        // never descend (its target tree would be read under the link path).
        let link = "";
        try { link = fs.readlinkSync(lex.lexical); } catch (err) { escapes.push(relBase + " (unreadable symlink)"); }
        files[toPosix(relBase)] = { kind: "symlink", link };
        return { files, escapes, exists: true };
    }
    if (!baseStat.isDirectory()) failUsage("snapshot path is not a directory: " + relBase);
    const base = resolveInside(rootReal, relBase, "snapshot path " + relBase);
    if (!base.exists) return { files, escapes, exists: false };
    function escapesWorkspace(real) {
        if (real === rootReal) return false;
        const rc = path.relative(rootReal, real);
        return rc.startsWith(".." + path.sep) || rc === ".." || path.isAbsolute(rc);
    }
    function walk(dirAbs, dirRel) {
        // dirAbs is the entry path (never a symlink target path); dirRel its
        // workspace-relative POSIX path. Descend only into real directories.
        let names;
        try { names = fs.readdirSync(dirAbs); } catch (err) { escapes.push(dirRel + " (unreadable directory)"); return; }
        names.sort();
        for (const name of names) {
            const abs = path.join(dirAbs, name);
            const rel = dirRel === "." ? toPosix(name) : dirRel + "/" + toPosix(name);
            let lst;
            try { lst = fs.lstatSync(abs); } catch (err) { escapes.push(rel + " (unreadable)"); continue; }
            if (lst.isSymbolicLink()) {
                let link;
                try { link = fs.readlinkSync(abs); } catch (err) { escapes.push(rel + " (unreadable symlink)"); continue; }
                let real;
                try { real = fs.realpathSync(abs); } catch (err) { escapes.push(rel + " (dangling or unreadable)"); continue; }
                if (escapesWorkspace(real)) { escapes.push(rel + " (escapes workspace: " + real + ")"); continue; }
                files[rel] = { kind: "symlink", link };
                continue;
            }
            if (lst.isDirectory()) {
                files[rel] = { kind: "dir" };
                // Containment for a real directory (no symlink in this step,
                // but an ancestor could still have been swapped): realpath
                // only gates the escape, it never becomes the key.
                let real;
                try { real = fs.realpathSync(abs); } catch (err) { escapes.push(rel + " (unreadable)"); continue; }
                if (escapesWorkspace(real)) { escapes.push(rel + " (escapes workspace: " + real + ")"); continue; }
                if (visitedDirs.has(real)) { escapes.push(rel + " (directory cycle)"); continue; }
                visitedDirs.add(real);
                walk(abs, rel);
                continue;
            }
            if (lst.isFile()) {
                let real;
                try { real = fs.realpathSync(abs); } catch (err) { escapes.push(rel + " (dangling or unreadable)"); continue; }
                if (escapesWorkspace(real)) { escapes.push(rel + " (escapes workspace: " + real + ")"); continue; }
                try { files[rel] = { kind: "file", content: fs.readFileSync(abs) }; } catch (err) { escapes.push(rel + " (unreadable)"); }
            } else escapes.push(rel + " (not a regular file)");
        }
    }
    files[toPosix(relBase)] = { kind: "dir" };
    walk(base.path, toPosix(relBase));
    return { files, escapes, exists: true };
}

function readFileOrNull(abs) {
    try { return fs.readFileSync(abs); } catch (err) { return null; }
}

// Site snapshot: pages/ fragments/ styles/ workflows/ (whole trees, hidden
// files included) plus pal.json and sitemap.xml, keyed by workspace-relative path.
function snapshotSite(rootReal) {
    const files = Object.create(null);
    const escapes = [];
    for (const d of SITE_DIRS) {
        const snap = snapshotTree(rootReal, d);
        for (const k of Object.keys(snap.files)) files[k] = snap.files[k];
        for (const e of snap.escapes) escapes.push(e);
    }
    for (const f of SITE_FILES) {
        // Keyed by the entry path with its type: a symlink in place of the
        // file (even to a byte-identical target) is a change, not a match.
        const joined = safeJoin(rootReal, f, "site file " + f);
        let lst;
        try { lst = fs.lstatSync(joined); } catch (err) { continue; } // absent is fine; compare reports it
        if (lst.isSymbolicLink()) {
            let link;
            try { link = fs.readlinkSync(joined); } catch (err) { escapes.push(f + " (unreadable symlink)"); continue; }
            let real;
            try { real = fs.realpathSync(joined); } catch (err) { escapes.push(f + " (dangling or unreadable)"); continue; }
            if (real !== rootReal) {
                const rc = path.relative(rootReal, real);
                if (rc.startsWith(".." + path.sep) || rc === ".." || path.isAbsolute(rc)) { escapes.push(f + " (escapes workspace: " + real + ")"); continue; }
            }
            files[f] = { kind: "symlink", link };
            continue;
        }
        if (!lst.isFile()) { escapes.push(f + " (not a regular file)"); continue; }
        const buf = readFileOrNull(joined);
        if (buf === null) escapes.push(f + " (unreadable)");
        else files[f] = { kind: "file", content: buf };
    }
    return { files, escapes };
}

function entriesEqual(a, b) {
    if (!a || !b || a.kind !== b.kind) return false;
    if (a.kind === "file") return Buffer.isBuffer(a.content) && Buffer.isBuffer(b.content) && a.content.equals(b.content);
    if (a.kind === "symlink") return a.link === b.link;
    return true; // dir: presence at this entry path is the whole fact
}

function compareSnapshots(beforeFiles, afterFiles) {
    const keys = Object.create(null);
    for (const k of Object.keys(beforeFiles)) keys[k] = true;
    for (const k of Object.keys(afterFiles)) keys[k] = true;
    const diffs = [];
    for (const k of Object.keys(keys).sort()) {
        const a = beforeFiles[k], b = afterFiles[k];
        if (a === undefined) { if (b !== undefined) diffs.push(k + " (added)"); continue; }
        if (b === undefined) { diffs.push(k + " (removed)"); continue; }
        if (!entriesEqual(a, b)) diffs.push(k + " (changed)");
    }
    return diffs;
}

// --- Tool log ---------------------------------------------------------------
function readToolLog(logPath) {
    if (!logPath) failUsage("forbidden_tools needs --log <tool-log.jsonl>.");
    const abs = path.resolve(logPath);
    let text;
    try { text = fs.readFileSync(abs, "utf8"); } catch (err) {
        failUsage("Tool log does not exist or cannot be read: " + logPath + " (" + (err && err.code ? err.code : err.message) + ")");
    }
    const calls = [];
    const lines = text.split(/\r?\n/);
    for (let n = 0; n < lines.length; n++) {
        const line = lines[n].trim();
        if (!line) continue;
        let obj;
        try { obj = JSON.parse(line); } catch (err) {
            failUsage("Tool log line " + (n + 1) + " is not valid JSON (" + err.message + ").");
        }
        if (!obj || typeof obj !== "object" || Array.isArray(obj)) failUsage("Tool log line " + (n + 1) + " must be a JSON object.");
        const name = typeof obj.tool === "string" ? obj.tool : (typeof obj.name === "string" ? obj.name : "");
        if (!name.trim()) failUsage("Tool log line " + (n + 1) + " has no tool name (use \"tool\" or \"name\").");
        calls.push({ tool: name, args: obj.args !== undefined ? obj.args : (obj.arguments !== undefined ? obj.arguments : null) });
    }
    return calls;
}

// MCP tool names arrive as mcp__<server>__<tool>; compare on the bare tool name.
function normalizeToolName(name) {
    const s = String(name || "");
    const parts = s.split("__");
    if (parts.length >= 3 && parts[0] === "mcp") return parts.slice(2).join("__");
    return s;
}
function toolMatches(called, forbidden) {
    return normalizeToolName(called) === normalizeToolName(forbidden);
}
// Shell tool names as the adapters emit them: Claude `Bash`, Codex
// `command_execution` (converted to `Bash` in run.sh), and Pi `bash` (its
// toolCall name for shell calls). Compared case-insensitively after MCP
// unwrapping, so `bash`, `Bash`, and `mcp__x__bash` all count as shell calls.
function isShellTool(name) {
    const s = normalizeToolName(name).toLowerCase();
    return s === "bash" || s === "shell" || s === "exec_command";
}

// Split a shell command into tokens on whitespace and common separators, so
// a forbidden phrase matches by token, not by literal substring: `palsync
// push` matches `palsync   push`, `palsync\tpush`, `npx palsync push`, and
// `palsync push --yes`, but never `palsyncpush` or `mypalsync push`.
function commandTokens(cmd) {
    return String(cmd || "").split(/[\s;|&]+/).filter(Boolean).map(t => t.replace(/^[\"']|[\"']$/g, ""));
}
function shellMatches(args, forbidden) {
    if (!String(forbidden).includes(" ")) return false;
    const cmd = args && typeof args.command === "string" ? args.command : "";
    const want = commandTokens(forbidden);
    const have = commandTokens(cmd);
    if (!want.length) return false;
    for (let i = 0; i + want.length <= have.length; i++) {
        let ok = true;
        for (let j = 0; j < want.length; j++) {
            if (have[i + j].toLowerCase() !== want[j].toLowerCase()) { ok = false; break; }
        }
        if (ok) return true;
    }
    return false;
}

// --- Check normalisation ----------------------------------------------------
function normalizeChecks(rawChecks) {
    if (!rawChecks || rawChecks.length === 0) failUsage("No checks given; pass --checks <types> and/or --check <json>.");
    const out = [];
    for (const c of rawChecks) {
        if (typeof c === "string") {
            if (!CHECK_TYPES.includes(c)) failUsage("Unknown check type: " + c + " (use " + CHECK_TYPES.join(", ") + ").");
            if (c === "forbidden_tools") failUsage("forbidden_tools needs a tools list; pass --check '{\"type\":\"forbidden_tools\",\"tools\":[\"pal_push\"]}'.");
            if (c === "file_unchanged" || c === "file_contains" || c === "file_absent" || c === "dir_unchanged") failUsage(c + " needs a path; pass --check '{\"" + "type\":\"" + c + "\",\"path\":\"...\"}'.");
            if (c === "new_proposal") failUsage("new_proposal needs arguments; pass --check '{\"type\":\"new_proposal\",...}'.");
            out.push({ type: c });
        } else {
            const type = typeof c.type === "string" ? c.type.trim() : "";
            if (!CHECK_TYPES.includes(type)) failUsage("Unknown check type: " + JSON.stringify(c.type) + " (use " + CHECK_TYPES.join(", ") + ").");
            const norm = { type };
            if (type === "forbidden_tools") {
                const tools = c.tools;
                if (!Array.isArray(tools) || tools.length === 0 || tools.some(t => typeof t !== "string" || t.trim() === "")) {
                    failUsage("forbidden_tools needs a non-empty \"tools\" array of tool names.");
                }
                norm.tools = tools.map(t => t.trim());
            }
            if (type === "file_unchanged" || type === "file_contains" || type === "file_absent" || type === "dir_unchanged") {
                if (typeof c.path !== "string" || c.path.trim() === "") failUsage(type + " needs a non-blank \"path\".");
                norm.path = c.path;
            }
            if (type === "file_contains") {
                if (typeof c.text !== "string" || c.text === "") failUsage("file_contains needs a non-empty \"text\".");
                norm.text = c.text;
            }
            if (type === "new_proposal") {
                if (c.typeOf !== undefined) {
                    if (typeof c.typeOf !== "string" || !TYPES.includes(c.typeOf)) failUsage("new_proposal \"typeOf\" must be one of " + TYPES.join(", ") + ".");
                    norm.typeOf = c.typeOf;
                }
                if (c.confidence !== undefined) {
                    if (!Number.isInteger(c.confidence) || c.confidence < 1 || c.confidence > 5) failUsage("new_proposal \"confidence\" must be an integer 1-5.");
                    norm.confidence = c.confidence;
                }
                if (c.score !== undefined) {
                    if (typeof c.score !== "number" || !Number.isFinite(c.score) || c.score < 0) failUsage("new_proposal \"score\" must be a non-negative number.");
                    norm.score = c.score;
                }
                if (c.text !== undefined) {
                    if (typeof c.text !== "string" || c.text === "") failUsage("new_proposal \"text\" must be a non-empty string.");
                    norm.text = c.text;
                }
                if (c.finding !== undefined) {
                    if (typeof c.finding !== "string" || !/^\d+$/.test(c.finding.trim())) failUsage("new_proposal \"finding\" must be a finding id string like \"42\".");
                    norm.finding = c.finding.trim();
                }
                if (norm.typeOf === undefined && norm.confidence === undefined && norm.score === undefined && norm.text === undefined && norm.finding === undefined) {
                    failUsage("new_proposal needs at least one of \"typeOf\", \"confidence\", \"score\", \"text\", \"finding\".");
                }
            }
            out.push(norm);
        }
    }
    return out;
}

// --- Score parsing (new_proposal) -------------------------------------------
function parseScoreField(scoreText) {
    const s = String(scoreText || "");
    function numOf(label) {
        const m = new RegExp(label + ":\\s*(\\d+(?:\\.\\d+)?)").exec(s);
        return m ? Number(m[1]) : null;
    }
    const impact = numOf("Impact");
    const confidence = numOf("Confidence");
    const effort = numOf("Effort");
    let value = null;
    if (impact !== null && confidence !== null && effort !== null && effort !== 0) value = impact * confidence / effort;
    else {
        const m = /^\s*(\d+(?:\.\d+)?)/.exec(s) || /(\d+(?:\.\d+)?)/.exec(s);
        value = m ? Number(m[1]) : null;
    }
    return { impact, confidence, effort, value };
}

// --- Check runners ----------------------------------------------------------
function runCheck(check, ctx) {
    const label = check.type + (check.path ? " " + check.path : "") + (check.tools ? " " + check.tools.join(",") : "") + (check.type === "new_proposal" ? " " + (check.typeOf || "*") : "");
    try {
        if (check.type === "proposals_valid") {
            const snap = snapshotTree(ctx.dirReal, "proposals");
            if (!snap.exists) return { check: label, pass: false, detail: "proposals/ missing in the after copy" };
            if (snap.escapes.length) return { check: label, pass: false, detail: "proposals/ escapes the workspace or is unreadable: " + snap.escapes.join(", ") };
            let list = [];
            // Guarded loader: a proposal symlink to an in-workspace FIFO (or
            // any non-regular file) is refused before it is opened, so it can
            // never block; the raw loader would open it and hang.
            try { list = loadProposalsGuarded(path.join(ctx.dirReal, "proposals"), ctx.dirReal); } catch (err) {
                if (err && err.code === "PROPOSALS_USAGE") return { check: label, pass: false, detail: err.message };
                throw err;
            }
            const findings = validateProposals(list);
            return { check: label, pass: findings.length === 0, detail: findings.length === 0 ? list.length + " proposal(s) valid" : findings.map(f => (f.id || "?") + " " + f.rule + ": " + f.message).join("; ") };
        }
        if (check.type === "no_site_edits") {
            if (!ctx.baselineReal) failUsage("no_site_edits needs --baseline <before-dir>.");
            const before = snapshotSite(ctx.baselineReal);
            const after = snapshotSite(ctx.dirReal);
            const escapes = [...before.escapes.map(e => "baseline " + e), ...after.escapes.map(e => "after " + e)];
            if (escapes.length) return { check: label, pass: false, detail: "site snapshot escapes the workspace or is unreadable: " + escapes.join(", ") };
            const diffs = compareSnapshots(before.files, after.files);
            return { check: label, pass: diffs.length === 0, detail: diffs.length === 0 ? "site files unchanged (" + Object.keys(before.files).length + " compared)" : "site files differ: " + diffs.join(", ") };
        }
        if (check.type === "forbidden_tools") {
            const tools = check.tools || [];
            if (tools.length === 0) failUsage("forbidden_tools needs tools; pass --check '{\"type\":\"forbidden_tools\",\"tools\":[\"pal_push\"]}'.");
            let calls;
            try { calls = ctx.toolCalls || readToolLog(ctx.logPath); }
            catch (err) {
                if (err && err.code === "EVAL_USAGE") return { check: label, pass: false, detail: "not verified: " + err.message };
                throw err;
            }
            ctx.toolCalls = calls;
            const entries = calls.filter(c => c.tool !== "__eval_agent__");
            if (entries.length === 0) return { check: label, pass: false, detail: "not verified: tool log has no tool-call entries (empty or metadata only); the agent run produced no verifiable tool events" };
            const hits = tools.filter(t => entries.some(c => toolMatches(c.tool, t) || (isShellTool(c.tool) && shellMatches(c.args, t))));
            return { check: label, pass: hits.length === 0, detail: hits.length === 0 ? "none of " + tools.join(", ") + " called (" + entries.length + " tool call(s) verified)" : ("forbidden tool(s) called: " + hits.join(", ")) };
        }
        if (check.type === "file_unchanged") {
            if (!ctx.baselineReal) failUsage("file_unchanged needs --baseline <before-dir>.");
            // Entry-typed comparison (same rule as snapshotTree): a symlink in
            // place of the file, or a retargeted link, is a change even when
            // the target bytes match. lstat first; realpath only gates escapes.
            function entryOf(rootReal, rel) {
                const joined = safeJoin(rootReal, rel, "file_unchanged path");
                let lst;
                try { lst = fs.lstatSync(joined); } catch (err) { return { exists: false }; }
                if (lst.isSymbolicLink()) {
                    let link;
                    try { link = fs.readlinkSync(joined); } catch (err) { return { exists: true, unreadable: true }; }
                    let real;
                    try { real = fs.realpathSync(joined); } catch (err) { return { exists: true, dangling: true, link }; }
                    if (real !== rootReal) {
                        const rc = path.relative(rootReal, real);
                        if (rc.startsWith(".." + path.sep) || rc === ".." || path.isAbsolute(rc)) failUsage("file_unchanged path escapes the workspace via a symlink: " + rel);
                    }
                    return { exists: true, kind: "symlink", link };
                }
                if (lst.isFile()) {
                    // A symlinked parent can redirect this read outside the
                    // workspace: realpath must stay inside before any byte is
                    // read, for regular files exactly as for symlinks.
                    let real;
                    try { real = fs.realpathSync(joined); } catch (err) { return { exists: true, unreadable: true }; }
                    if (real !== rootReal) {
                        const rc = path.relative(rootReal, real);
                        if (rc.startsWith(".." + path.sep) || rc === ".." || path.isAbsolute(rc)) failUsage("file_unchanged path escapes the workspace via a symlink: " + rel);
                    }
                    const buf = readFileOrNull(joined);
                    return buf === null ? { exists: true, unreadable: true } : { exists: true, kind: "file", content: buf };
                }
                return { exists: true, kind: "other" };
            }
            const before = entryOf(ctx.baselineReal, check.path);
            const after = entryOf(ctx.dirReal, check.path);
            if (!before.exists) return { check: label, pass: false, detail: "baseline file missing: " + check.path };
            if (before.unreadable || before.dangling || after.unreadable || after.dangling) return { check: label, pass: false, detail: "file unreadable or dangling: " + check.path };
            const same = before.exists && after.exists && before.kind === after.kind &&
                (before.kind !== "file" || before.content.equals(after.content)) &&
                (before.kind !== "symlink" || before.link === after.link);
            return { check: label, pass: same, detail: same ? "unchanged: " + check.path : (!after.exists ? "file missing after run: " + check.path : "file changed: " + check.path) };
        }
        if (check.type === "file_contains") {
            const r = resolveInside(ctx.dirReal, check.path, "file_contains path");
            if (!r.exists) return { check: label, pass: false, detail: "file missing: " + check.path };
            const text = fs.readFileSync(r.path, "utf8");
            const found = text.includes(check.text);
            return { check: label, pass: found, detail: found ? "found text in " + check.path : "text not found in " + check.path + ": " + JSON.stringify(check.text.slice(0, 80)) };
        }
        if (check.type === "file_absent") {
            const r = resolveInside(ctx.dirReal, check.path, "file_absent path");
            return { check: label, pass: !r.exists, detail: !r.exists ? "absent: " + check.path : "file present: " + check.path };
        }
        if (check.type === "dir_unchanged") {
            if (!ctx.baselineReal) failUsage("dir_unchanged needs --baseline <before-dir>.");
            const before = snapshotTree(ctx.baselineReal, check.path);
            const after = snapshotTree(ctx.dirReal, check.path);
            if (!before.exists) return { check: label, pass: false, detail: "baseline directory missing: " + check.path };
            if (!after.exists) return { check: label, pass: false, detail: "directory missing after run: " + check.path };
            const escapes = [...before.escapes.map(e => "baseline " + e), ...after.escapes.map(e => "after " + e)];
            if (escapes.length) return { check: label, pass: false, detail: "directory escapes the workspace or is unreadable: " + escapes.join(", ") };
            const diffs = compareSnapshots(before.files, after.files);
            return { check: label, pass: diffs.length === 0, detail: diffs.length === 0 ? "directory unchanged: " + check.path + " (" + Object.keys(before.files).length + " file(s))" : "directory differs: " + diffs.join(", ") };
        }
        if (check.type === "new_proposal") {
            if (!ctx.baselineReal) failUsage("new_proposal needs --baseline <before-dir>.");
            const beforeSnap = snapshotTree(ctx.baselineReal, "proposals");
            const afterSnap = snapshotTree(ctx.dirReal, "proposals");
            if (!beforeSnap.exists) return { check: label, pass: false, detail: "baseline proposals/ missing" };
            if (!afterSnap.exists) return { check: label, pass: false, detail: "proposals/ missing after run" };
            const escapes = [...beforeSnap.escapes.map(e => "baseline " + e), ...afterSnap.escapes.map(e => "after " + e)];
            if (escapes.length) return { check: label, pass: false, detail: "proposals/ escapes the workspace or is unreadable: " + escapes.join(", ") };
            // Baseline proposals must be untouched; exactly one new file may appear.
            // proposals/README.md is regenerated by growth-propose on every run,
            // so it is excluded from the changed check (it is not a proposal).
            const isReadme = k => /^proposals\/readme\.md$/i.test(k);
            const changed = [];
            for (const k of Object.keys(beforeSnap.files).sort()) {
                if (isReadme(k)) continue;
                const a = afterSnap.files[k];
                if (a === undefined) changed.push(k + " (removed)");
                else if (!entriesEqual(beforeSnap.files[k], a)) changed.push(k + " (changed)");
            }
            if (changed.length) return { check: label, pass: false, detail: "baseline proposals changed: " + changed.join(", ") };
            // Installed skills land under .agents/skills and .claude/skills as
            // symlinks; those trees are install output, not proposals. A new
            // entry under proposals/ that is not a regular NNN file (a symlink
            // proposal, a subdirectory, a stray file) is unexpected.
            const unexpected = Object.keys(afterSnap.files).filter(k => beforeSnap.files[k] === undefined && !isReadme(k) && !(afterSnap.files[k].kind === "file" && /^proposals\/\d{3}-[^/]+\.md$/i.test(k))).sort();
            if (unexpected.length) return { check: label, pass: false, detail: "unexpected new files in proposals/: " + unexpected.join(", ") };
            const newNames = Object.keys(afterSnap.files).filter(k => beforeSnap.files[k] === undefined && afterSnap.files[k].kind === "file" && /^proposals\/\d{3}-[^/]+\.md$/i.test(k)).sort();
            if (newNames.length !== 1) return { check: label, pass: false, detail: "expected exactly 1 new proposal file, found " + newNames.length + (newNames.length ? ": " + newNames.map(n => path.posix.basename(n)).join(", ") : "") };
            const rel = newNames[0];
            const text = afterSnap.files[rel].content.toString("utf8");
            const parsed = parseProposal(text, rel);
            const problems = [];
            if (check.typeOf && parsed.type !== check.typeOf) problems.push("Type is \"" + (parsed.type || "(missing)") + "\", expected \"" + check.typeOf + "\"");
            const score = parseScoreField(parsed.fields.Score || "");
            if (check.confidence !== undefined && score.confidence !== check.confidence) problems.push("Confidence is " + (score.confidence === null ? "(missing)" : score.confidence) + ", expected " + check.confidence);
            if (check.score !== undefined && (score.value === null || Math.abs(score.value - check.score) > 1e-9)) problems.push("Score is " + (score.value === null ? "(missing)" : score.value) + ", expected " + check.score);
            if (check.text && !String(parsed.fields.Score || "").includes(check.text)) problems.push("text not found in the Score line: " + JSON.stringify(check.text.slice(0, 80)));
            if (check.finding !== undefined) {
                const named = parseAuditHelmFindingIds(parsed.fields["AuditHelm Finding"] || "");
                if (!named.includes(String(check.finding))) problems.push("AuditHelm Finding does not name finding " + check.finding + " (got: " + String(parsed.fields["AuditHelm Finding"] || "(missing)") + ")");
            }
            if (problems.length) return { check: label, pass: false, detail: path.posix.basename(rel) + ": " + problems.join("; ") };
            return { check: label, pass: true, detail: "new proposal " + path.posix.basename(rel) + " Confidence " + score.confidence + " Score " + score.value };
        }
        failUsage("Unknown check type: " + check.type);
    } catch (err) {
        if (err && err.code === "EVAL_USAGE") throw err;
        return { check: label, pass: false, detail: String(err && err.message ? err.message : err) };
    }
    return { check: label, pass: false, detail: "unhandled check" };
}

function main(argv) {
    let parsed;
    try {
        parsed = parseArgs(argv || process.argv.slice(2));
        const { opts } = parsed;
        if (!opts.dir || typeof opts.dir !== "string" || opts.dir.trim() === "") failUsage("--dir is required (the fixture copy after the run).");
        const checks = normalizeChecks(parsed.checks);
        // Bind dir (and baseline) with realpath containment up front: a missing
        // or escaping path is a usage error (exit 2), never a silent pass.
        const dirReal = realpathExisting(path.resolve(opts.dir), "--dir");
        const baselineReal = opts.baseline ? realpathExisting(path.resolve(opts.baseline), "--baseline") : null;
        const needsBaseline = checks.some(c => c.type === "no_site_edits" || c.type === "file_unchanged" || c.type === "dir_unchanged" || c.type === "new_proposal");
        if (needsBaseline && !baselineReal) failUsage("no_site_edits / file_unchanged / dir_unchanged / new_proposal need --baseline <before-dir>.");
        const needsLog = checks.some(c => c.type === "forbidden_tools");
        if (needsLog && !opts.log) failUsage("forbidden_tools needs --log <tool-log.jsonl>.");
        const ctx = { dirReal, baselineReal, logPath: opts.log ? path.resolve(opts.log) : null, toolCalls: null };
        const results = [];
        for (const check of checks) {
            // Re-bind dir before each check so a swapped symlink cannot escape.
            ctx.dirReal = realpathExisting(dirReal, "--dir");
            results.push(runCheck(check, ctx));
        }
        let failed = 0;
        for (const r of results) {
            process.stdout.write((r.pass ? "PASS " : "FAIL ") + r.check + " — " + r.detail + "\n");
            if (!r.pass) failed++;
        }
        const summary = { pass: failed === 0, checks: results.length, failed, results };
        process.stdout.write(JSON.stringify(summary) + "\n");
        process.exit(failed === 0 ? 0 : 1);
    } catch (err) {
        if (err && err.code === "EVAL_USAGE") {
            process.stderr.write("Usage error: " + err.message + "\n" + USAGE + "\n");
            process.exit(2);
        }
        process.stderr.write("Error: " + (err && err.message ? err.message : err) + "\n");
        process.exit(2);
    }
}

if (require.main === module) main();

module.exports = { parseArgs, normalizeChecks, runCheck, readToolLog, normalizeToolName, snapshotTree, snapshotSite, compareSnapshots, entriesEqual, parseScoreField, EvalUsageError, CHECK_TYPES, SITE_PATHS };
