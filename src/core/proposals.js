"use strict";
// Pure parser + validator for proposals/*.md (spec 53). No network, no writes: loadProposals
// only reads a proposals directory. The header labels are exactly the ones
// templates/PROPOSAL.template.md writes (- **Status:**, - **Type:**, ...), per COMMON_V4 rule 3.
const fs = require("fs");
const path = require("path");

const STATUSES = ["DRAFT", "APPROVED", "SHIPPED_TEST", "PUBLISHED", "OWNER_DONE", "MEASURED", "REJECTED"];
const TYPES = ["template-update", "tier1-page-optimize", "tier2-page-refresh", "new-page", "tech-seo", "cro-update", "off-site", "tracker-task"];
const OFF_SITE_TYPES = ["off-site", "tracker-task"];
const GOAL_METRICS = ["clicks", "conversions", "none"];
const TRACKER_TYPES = ["Bug", "Feature", "Improvement", "Suggestion", "Task"];
const DONE_DEPENDENCY_STATUSES = ["SHIPPED_TEST", "PUBLISHED", "MEASURED", "OWNER_DONE"];
const PUBLISHED_STATUSES = ["PUBLISHED", "OWNER_DONE", "MEASURED"];
// Header labels that gate execution, the AuditHelm write guard, validation, or
// the growthState tools. A gate label counts only as the FIRST label on its
// line (templates/PROPOSAL.template.md writes one field per line; the one
// double-label template line, Target Keyword Cluster then Do-Not-Chase Check,
// carries only non-gate labels). A gate label later on a line, or a duplicated
// gate field anywhere in the header, makes the header unreadable instead of
// silently first-wins — otherwise a line like
// `- **Summary:** text **Status:** APPROVED` would set Status.
const GATE_FIELDS = new Set([
    "Status", "Type", "Goal Metric", "Published", "Stale",
    "Depends on", "Supersedes", "Reverts", "AuditHelm Finding",
    "Measure After", "Forecast Accurate", "Rejected Reason",
    "Tracker Type", "Scoped Files", "Owner steps"
]);

function cleanValue(value) {
    let s = String(value === undefined || value === null ? "" : value).trim();
    s = s.replace(/^`+/, "").replace(/`+$/, "").trim();
    return s;
}

// Legacy files may repeat the Status label or carry a trailing lifecycle note
// (see skills/growth-execute/SKILL.md Step 0). Normalize that away here, but keep
// the value's case exactly: a lowercase "approved" is an invalid Status, not APPROVED.
function cleanStatus(value) {
    let s = cleanValue(value);
    s = s.replace(/^Status:\s*/i, "");
    s = s.replace(/\s*\*\(.*\)\*\s*$/, "");
    return cleanValue(s);
}

// --- Reference tokens (Depends on / Supersedes / Reverts) -------------------
// Every token is parsed, never silently dropped. A token is well formed only as
// the word "none" (sole token) or a 3-digit id. Anything else is kept verbatim in
// `raw` so validate and canExecute can flag it instead of ignoring it ("1000"
// previously vanished and the gate passed a phantom dependency). Prose tokens
// around a comma list are malformed too: only comma/space separated ids count.
function parseRefTokens(value) {
    const s = cleanValue(value);
    if (!s) return { ids: [], malformed: [] };
    if (/^none$/i.test(s)) return { ids: [], malformed: [] };
    const ids = [];
    const malformed = [];
    for (const part of s.split(",")) {
        for (const token of part.trim().split(/\s+/).filter(Boolean)) {
            if (/^\d{3}$/.test(token)) ids.push(token);
            else malformed.push(token);
        }
    }
    return { ids, malformed };
}

function extractIds(value) {
    return parseRefTokens(value).ids;
}

// --- Masking ---------------------------------------------------------------
// Header fields inside HTML comments and fenced code blocks are examples, not
// real fields. Blank them out (keeping line count and offsets for sections)
// before header parsing so a commented-out `- **Status:**` never wins.
// Indent width in columns, with CommonMark tab stops of 4 (a tab moves to the
// next multiple of 4, so "  \t" is 4 columns, not 6).
function indentWidth(ws) {
    let col = 0;
    for (const ch of ws) col += ch === "\t" ? 4 - (col % 4) : 1;
    return col;
}

// A list item line: indent, marker (`-`, `+`, `*`, `1.`, `1)`), then spaces
// or the end of the line.
const LIST_ITEM = /^([ \t]*)([-+*]|\d{1,9}[.)])([ \t]+|$)/;
// A thematic break (after the indent): 3+ of the same `*`, `-`, or `_` with
// optional spaces/tabs between, and nothing else.
const THEMATIC_BREAK = /^([-*_])(?:[ \t]*\1){2,}[ \t]*$/;

// CommonMark thematic break: indent 0-3 columns, then 3+ of the same marker
// character with optional spaces/tabs between, and nothing else. Checked
// before the list-item test so `* * *` and `- - -` are not tracked as list
// items; a pushed item would change how a later indented fence opens (its
// content column becomes the fence base), hiding real rows after the fence.
function isThematicBreak(line, indent) {
    if (indent > 3) return false;
    const rest = line.slice(/^[ \t]*/.exec(line)[0].length);
    return THEMATIC_BREAK.test(rest);
}
// A fence opener after the indent (and after a list marker, if any).
const FENCE_OPEN = /^(`{3,}|~{3,})([^]*)$/;

function fenceOpener(text) {
    const m = FENCE_OPEN.exec(text);
    // CommonMark: a backtick fence's info string may not contain a backtick
    // (```a`b is inline code text, not a fence).
    if (!m || (m[1][0] === "`" && m[2].includes("`"))) return null;
    return m[1];
}

function maskIgnored(lines) {
    const out = [];
    let inComment = false;
    let inFence = false;
    let fenceChar = "";
    let fenceLen = 0;
    let fenceIndent = 0;
    // Content column of the list item that holds the open fence (0 = none).
    let fenceBase = 0;
    // Content columns of the open list items, outermost first. A non-blank
    // line indented less than an item's content column ends that item.
    const items = [];
    const openFence = (run, indent, base) => {
        inFence = true;
        fenceChar = run[0];
        fenceLen = run.length;
        fenceIndent = indent;
        fenceBase = base;
    };
    for (const rawLine of lines) {
        let line = String(rawLine);
        const lead = /^[ \t]*/.exec(line)[0];
        const ind = indentWidth(lead);
        if (inFence) {
            if (fenceBase > 0 && line.trim() && ind < fenceBase) {
                // The line leaves the list item, which ends the item and its
                // fence (CommonMark). The line is then read as a normal line,
                // so a fence marker here opens a new top-level fence.
                inFence = false; fenceChar = ""; fenceLen = 0; fenceIndent = 0; fenceBase = 0;
            } else {
                // Only a run of the same character with length >= the opener
                // closes the fence (CommonMark rules), so a ```` fence stays one
                // fence across ``` lines and a ~~~ fence is never closed by ```.
                const closeRun = fenceChar === "~" ? "~{" + fenceLen + ",}" : "`{" + fenceLen + ",}";
                const closeMatch = new RegExp("^([ \\t]*)" + closeRun + "[ \\t]*$").exec(line);
                let close = false;
                if (closeMatch) {
                    // In a list item, a closer sits 0-3 columns past the item's
                    // content column. Outside a list, a closer at 0-3 closes; an
                    // opener indented N > 3 also closes at up to N columns.
                    close = fenceBase > 0
                        ? ind >= fenceBase && ind - fenceBase <= 3
                        : ind <= Math.max(3, fenceIndent);
                }
                if (close) { inFence = false; fenceChar = ""; fenceLen = 0; fenceIndent = 0; fenceBase = 0; }
                out.push("");
                continue;
            }
        }
        if (!inComment && line.trim()) {
            while (items.length && ind < items[items.length - 1]) items.pop();
            const li = !isThematicBreak(line, ind) ? LIST_ITEM.exec(line) : null;
            if (li) {
                // Content column: after the marker and its spaces; one column
                // past the marker when no text follows or the gap is 5+ columns.
                const markerEnd = indentWidth(li[1]) + li[2].length;
                let col = indentWidth(li[1] + li[2] + li[3]);
                const gap = col - markerEnd;
                if (!li[3] || gap > 4) col = markerEnd + 1;
                items.push(col);
                // A fence right after the marker opens only when the gap is
                // 1-4 columns: with a 5+ column gap the content is an indented
                // code block, not a fence (so `-     ```` never hides the
                // lines after it). The content column already encodes this.
                const run = gap <= 4 && li[3] ? fenceOpener(line.slice(li[0].length)) : null;
                if (run) {
                    // `- ```` opens a fence inside the new list item.
                    openFence(run, col, col);
                    out.push("");
                    continue;
                }
            }
        }
        const run = !inComment ? fenceOpener(line.slice(lead.length)) : null;
        if (run) {
            const top = items.length ? items[items.length - 1] : 0;
            // A fence opener inside a list item opens only when its indent is
            // 0-3 columns past the item's content column; deeper indent
            // inside the item is indented code, not a fence.
            if (!(top > 0 && ind - top > 3)) {
                openFence(run, ind, ind >= top ? top : 0);
                out.push("");
                continue;
            }
        }
        // Strip HTML comments, which may span lines or share a line with content.
        let kept = "";
        let i = 0;
        while (i < line.length) {
            if (inComment) {
                const end = line.indexOf("-->", i);
                if (end === -1) { i = line.length; break; }
                inComment = false;
                i = end + 3;
            } else {
                const start = line.indexOf("<!--", i);
                if (start === -1) { kept += line.slice(i); break; }
                kept += line.slice(i, start);
                const end = line.indexOf("-->", start + 4);
                if (end === -1) { inComment = true; i = line.length; break; }
                i = end + 3;
            }
        }
        out.push(kept);
    }
    return out;
}

// Strict header reader (spec 58). The header is every line before the first
// `## ` heading, and it holds the fields that gate execution and the AuditHelm
// write guard. It accepts only layouts with one meaning in every Markdown
// reader, and returns a `problem` otherwise, so the caller reads no fields
// (fail closed) instead of guessing:
//  - no code fence (``` or ~~~ at the start of a line, also after `>` or a
//    list marker); a fence mark inside a whole-line HTML comment or inside
//    text is harmless;
//  - an HTML comment only as its own block: it starts a line (indent 0-3) with
//    `<!--` and has no text after the `-->` that ends it;
//  - no `- **Label:**` line indented 4+ columns (it may be an indented code
//    block, or a nested field that another reader would drop).
// Lines split on every CommonMark line ending (LF, CRLF, bare CR).
function readHeader(source) {
    const lines = String(source).split(/\r\n|\r|\n/);
    const out = [];
    let inComment = false;
    const problemAt = (n, what) => ({ lines: [], problem: "line " + (n + 1) + " of the header (before the first ## heading) has " + what + "." });
    for (let n = 0; n < lines.length; n++) {
        const line = lines[n];
        if (inComment) {
            const end = line.indexOf("-->");
            if (end !== -1) {
                if (line.slice(end + 3).trim()) return problemAt(n, "text after the end of an HTML comment");
                inComment = false;
            }
            out.push("");
            continue;
        }
        // Heading syntax only: `##` then a space or tab (a no-break space is text).
        if (/^##[ \t]/.test(line)) break;
        const lead = /^[ \t]*/.exec(line)[0];
        const width = indentWidth(lead);
        const open = line.indexOf("<!--");
        if (open !== -1) {
            if (open !== lead.length || width > 3) return problemAt(n, "an HTML comment that does not start its own line");
            // `<!-->` and `<!--->` end at once in some readers and not in
            // others, so they are refused; the end must follow the full opener.
            if (/^<!---?>/.test(line.slice(open))) return problemAt(n, "an HTML comment written as <!--> or <!--->");
            const end = line.indexOf("-->", open + 4);
            if (end === -1) inComment = true;
            else if (line.slice(end + 3).trim()) return problemAt(n, "text after the end of an HTML comment");
            out.push("");
            continue;
        }
        // A fence can start a line, also after `>` or list markers. Inline
        // ``` inside text (for example in a field value) is not a fence.
        if (/^[ \t]*(?:(?:>|[-+*]|\d{1,9}[.)])[ \t]*)*(?:```|~~~)/.test(line)) return problemAt(n, "a code fence; move examples below the first ## heading");
        if (width > 3 && line.trim().startsWith("- **")) return problemAt(n, "a field line indented 4 or more columns");
        out.push(line);
    }
    if (inComment) return { lines: [], problem: "an HTML comment in the header (before the first ## heading) that never ends." };
    return { lines: out, problem: null };
}

// CommonMark inline code spans on one line: a run of N backticks opens a span
// and the next run of exactly N backticks closes it; other-length runs inside
// are literal; an unmatched run is literal text. Returns the [start, end)
// ranges of closed spans (delimiters included). A label inside a span is
// example text, never a field.
function codeSpanRanges(text) {
    const ranges = [];
    let i = 0;
    const s = String(text);
    while (i < s.length) {
        if (s[i] !== "`") { i++; continue; }
        let j = i;
        while (j < s.length && s[j] === "`") j++;
        const n = j - i;
        let k = j;
        let closeEnd = -1;
        while (k < s.length) {
            if (s[k] !== "`") { k++; continue; }
            let m = k;
            while (m < s.length && s[m] === "`") m++;
            if (m - k === n) { closeEnd = m; break; }
            k = m;
        }
        if (closeEnd === -1) { i = j; continue; }
        ranges.push([i, closeEnd]);
        i = closeEnd;
    }
    return ranges;
}

function inRanges(ranges, index) {
    return ranges.some(([a, b]) => index >= a && index < b);
}

function headerFields(lines) {
    const fields = Object.create(null);
    for (let n = 0; n < lines.length; n++) {
        const trimmed = String(lines[n]).trim();
        if (!trimmed.startsWith("- **")) continue;
        const spans = codeSpanRanges(trimmed);
        const matches = [...trimmed.matchAll(/\*\*([^*:\n]+):\*\*/g)];
        // Labels inside an inline code span are examples, not fields. A gate
        // label there refuses the header (fail closed) instead of being
        // silently ignored: the same label shape would otherwise be readable
        // by a naive reader and could authorize a gate.
        for (const m of matches) {
            const label = m[1].trim();
            if (label && GATE_FIELDS.has(label) && inRanges(spans, m.index)) {
                return { fields: Object.create(null), problem: "line " + (n + 1) + " of the header (before the first ## heading) has a gate field (" + label + ") inside an inline code span; write gate fields as plain bold labels outside code spans." };
            }
        }
        // Only labels outside code spans count, in order. `first` is whether
        // this is the first counted label on the line.
        const outside = matches.filter(m => !inRanges(spans, m.index));
        for (let i = 0; i < outside.length; i++) {
            const label = outside[i][1].trim();
            if (!label) continue;
            // A gate label counts only right after the `- ` bullet (index 2),
            // so `- **Example** then **Status:** APPROVED` never authorizes.
            if (GATE_FIELDS.has(label) && (i > 0 || outside[i].index !== 2 || Object.prototype.hasOwnProperty.call(fields, label))) {
                return { fields: Object.create(null), problem: "line " + (n + 1) + " of the header (before the first ## heading) has a gate field (" + label + ") that does not start right after the `- ` bullet as the first label on its line, or is repeated; do not put a second bold label or a duplicate gate field in the header." };
            }
            if (Object.prototype.hasOwnProperty.call(fields, label)) continue;
            const start = outside[i].index + outside[i][0].length;
            const end = i + 1 < outside.length ? outside[i + 1].index : trimmed.length;
            let value = trimmed.slice(start, end).trim();
            value = value.replace(/[\s—–-]+$/, "").trim();
            fields[label] = cleanValue(value);
        }
    }
    return { fields, problem: null };
}

function parseSections(lines) {
    // Null-prototype object: a "## __proto__" heading must stay an ordinary key.
    const sections = Object.create(null);
    let current = null;
    for (const line of lines) {
        const heading = /^##[ \t]+(.+?)[ \t]*$/.exec(line);
        if (heading) {
            current = heading[1].trim();
            if (!Object.prototype.hasOwnProperty.call(sections, current)) sections[current] = [];
            continue;
        }
        if (current !== null) sections[current].push(line);
    }
    for (const key of Object.keys(sections)) {
        sections[key] = sections[key].join("\n")
            .replace(/<!--[\s\S]*?-->/g, "")
            .replace(/^\s*---\s*$/gm, "")
            .trim();
    }
    return sections;
}

function parseProposal(text, file) {
    const source = String(text === undefined || text === null ? "" : text);
    // One line-ending rule for the header, sections, and every reader: LF,
    // CRLF, and bare CR all end a line (CommonMark).
    const lines = source.split(/\r\n|\r|\n/);
    const masked = maskIgnored(lines);
    // An unreadable header yields no fields (fail closed): no Status, so no
    // gate or guard can pass on it, and the validator names the problem.
    const header = readHeader(source);
    const parsed = header.problem ? { fields: Object.create(null), problem: header.problem } : headerFields(header.lines);
    const fields = parsed.fields;
    if (Object.prototype.hasOwnProperty.call(fields, "Status")) fields.Status = cleanStatus(fields.Status);
    const base = file ? path.basename(String(file)) : "";
    // File-name id grammar: exactly three digits, then a hyphen (NNN-). A
    // short or long digit run (1-x.md, 1000-test.md) is not an id; the
    // validator reports invalid-id instead of guessing an id for it.
    const idMatch = /^(\d{3})-/.exec(base);
    const sections = parseSections(masked);
    const depends = parseRefTokens(fields["Depends on"]);
    const supersedes = parseRefTokens(fields.Supersedes);
    const reverts = parseRefTokens(fields.Reverts);
    return {
        file: file || null,
        id: idMatch ? idMatch[1] : null,
        fields,
        sections,
        status: fields.Status || "",
        type: fields.Type || "",
        goalMetric: fields["Goal Metric"] || "",
        published: fields.Published || "",
        dependsOn: depends.ids,
        supersedes: supersedes.ids,
        reverts: reverts.ids,
        // Raw tokens that are not "none" and not a 3-digit id. Validate and
        // canExecute flag every one; no dependency is ever silently dropped.
        malformedRefs: [
            ...depends.malformed.map(token => ({ field: "Depends on", token })),
            ...supersedes.malformed.map(token => ({ field: "Supersedes", token })),
            ...reverts.malformed.map(token => ({ field: "Reverts", token }))
        ],
        headerProblem: parsed.problem,
        stale: Object.prototype.hasOwnProperty.call(fields, "Stale") ? fields.Stale : null,
        summary: sections.Summary || ""
    };
}

class ProposalsError extends Error {
    constructor(message) {
        super(message);
        this.name = "ProposalsError";
        this.code = "PROPOSALS_USAGE";
    }
}

function realpathOf(p) {
    try { return fs.realpathSync(p); } catch (err) { return null; }
}

function isPathInsideDir(parent, child) {
    const rel = path.relative(parent, child);
    return rel === "" || (!rel.startsWith(".." + path.sep) && rel !== ".." && !path.isAbsolute(rel));
}

// One guarded loader for every workspace path (MCP growth tools, the proposals
// CLI, growthState, and the AuditHelm finding guard): the proposals directory
// and every file must resolve inside the workspace by realpath, and a file is
// opened only after its realpath is confirmed inside AND stat confirms a
// regular file — so a symlinked proposal from outside is refused without
// being read, and a FIFO/device/socket is never opened (it would block a
// read forever). `dirReal` is the realpath of the proposals directory and
// `workspaceReal` the realpath of the workspace. A missing/unreadable
// directory or file throws ProposalsError (callers report it as a usage
// error, exit 2) — never a silent clean pass. An existing but empty
// directory loads as []. The returned proposals keep the lexical `file`
// path (dirReal-joined), so findings name the same paths as before.
function loadProposalsGuarded(dirReal, workspaceReal) {
    const dir = dirReal;
    const wsReal = workspaceReal;
    if (!dir || typeof dir !== "string") throw new ProposalsError("Proposals directory is missing; point --dir at the workspace root.");
    if (!wsReal || !isPathInsideDir(wsReal, dir)) {
        throw new ProposalsError("Proposals directory escapes the workspace: " + dir + " resolves outside " + workspaceReal + ".");
    }
    let stat;
    try {
        stat = fs.statSync(dir);
    } catch (err) {
        throw new ProposalsError("Proposals directory does not exist or cannot be read: " + dir + " (" + (err && err.code ? err.code : err.message) + ")");
    }
    if (!stat.isDirectory()) throw new ProposalsError("Proposals path is not a directory: " + dir);
    let entries;
    try {
        entries = fs.readdirSync(dir);
    } catch (err) {
        throw new ProposalsError("Proposals directory cannot be read: " + dir + " (" + (err && err.code ? err.code : err.message) + ")");
    }
    return entries
        .filter(name => /\.md$/i.test(name) && !/^readme\.md$/i.test(name) && !name.startsWith("."))
        .sort()
        .map(name => {
            const file = path.join(dir, name);
            const fileReal = realpathOf(file);
            if (!fileReal || !isPathInsideDir(wsReal, fileReal)) {
                throw new ProposalsError("Proposal file escapes the workspace: " + file + " resolves outside " + workspaceReal + ".");
            }
            let fileStat;
            try {
                fileStat = fs.statSync(fileReal);
            } catch (err) {
                throw new ProposalsError("Proposal file cannot be read: " + file + " (" + (err && err.code ? err.code : err.message) + ")");
            }
            if (!fileStat.isFile()) {
                throw new ProposalsError("Proposal file is not a regular file: " + file + ".");
            }
            try {
                return parseProposal(fs.readFileSync(fileReal, "utf8"), file);
            } catch (err) {
                throw new ProposalsError("Proposal file cannot be read: " + file + " (" + (err && err.code ? err.code : err.message) + ")");
            }
        });
}

// Load a proposals directory. A missing/unreadable directory or an unreadable
// file throws ProposalsError (callers report it as a usage error, exit 2) —
// never a silent clean pass. An existing but empty directory loads as [].
// This raw loader is for direct callers that already hold a trusted path
// (tests, the eval harness after its own snapshot guard); workspace entry
// points must use loadProposalsGuarded / loadProposalsInWorkspace so a file
// is never opened before its realpath is confirmed inside the workspace.
function loadProposals(dir) {
    if (!dir || typeof dir !== "string") throw new ProposalsError("Proposals directory is missing; point --dir at the workspace root.");
    let stat;
    try {
        stat = fs.statSync(dir);
    } catch (err) {
        throw new ProposalsError("Proposals directory does not exist or cannot be read: " + dir + " (" + (err && err.code ? err.code : err.message) + ")");
    }
    if (!stat.isDirectory()) throw new ProposalsError("Proposals path is not a directory: " + dir);
    let entries;
    try {
        entries = fs.readdirSync(dir);
    } catch (err) {
        throw new ProposalsError("Proposals directory cannot be read: " + dir + " (" + (err && err.code ? err.code : err.message) + ")");
    }
    return entries
        .filter(name => /\.md$/i.test(name) && !/^readme\.md$/i.test(name) && !name.startsWith("."))
        .sort()
        .map(name => {
            const file = path.join(dir, name);
            try {
                return parseProposal(fs.readFileSync(file, "utf8"), file);
            } catch (err) {
                throw new ProposalsError("Proposal file cannot be read: " + file + " (" + (err && err.code ? err.code : err.message) + ")");
            }
        });
}

function validDate(value) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(cleanValue(value));
    if (!m) return false;
    const year = Number(m[1]), month = Number(m[2]), day = Number(m[3]);
    const date = new Date(Date.UTC(year, month - 1, day));
    return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function countsById(list) {
    const counts = new Map();
    for (const p of list || []) {
        if (p && p.id) counts.set(p.id, (counts.get(p.id) || 0) + 1);
    }
    return counts;
}

function byIdMap(list) {
    const map = new Map();
    for (const p of list || []) {
        if (p && p.id && !map.has(p.id)) map.set(p.id, p);
    }
    return map;
}

function cycleFindings(list, push) {
    const byId = byIdMap(list);
    const state = new Map(); // id -> "visiting" | "done"
    const stack = [];
    const reported = new Set();
    function visit(id) {
        state.set(id, "visiting");
        stack.push(id);
        const proposal = byId.get(id);
        for (const dep of (proposal && proposal.dependsOn) || []) {
            if (!byId.has(dep)) continue;
            if (state.get(dep) === "visiting") {
                const cycle = stack.slice(stack.indexOf(dep)).concat(dep);
                const key = cycle.slice(0, -1).sort().join(",");
                if (!reported.has(key)) {
                    reported.add(key);
                    for (const member of new Set(cycle)) {
                        const owner = byId.get(member);
                        push(owner, "dependency-cycle", "Depends on cycle: " + cycle.join(" -> ") + ".");
                    }
                }
            } else if (!state.has(dep)) {
                visit(dep);
            }
        }
        stack.pop();
        state.set(id, "done");
    }
    for (const p of list || []) {
        if (p && p.id && byId.get(p.id) === p && !state.has(p.id)) visit(p.id);
    }
}

function validateProposals(list) {
    const proposals = Array.isArray(list) ? list : [];
    const findings = [];
    const push = (p, rule, message) => findings.push({ file: (p && p.file) || null, id: (p && p.id) || null, rule, message });
    const counts = countsById(proposals);
    const idSet = new Set(counts.keys());

    for (const p of proposals) {
        if (!p) continue;
        if (!p.id) {
            push(p, "invalid-id", "File name must start with exactly three digits and a hyphen (NNN-).");
        } else if (counts.get(p.id) > 1) {
            push(p, "duplicate-id", "Proposal id " + p.id + " is used by more than one file in proposals/.");
        }

        if (p.headerProblem) {
            push(p, "unreadable-header", "The header cannot be read safely: " + p.headerProblem);
        }
        const status = p.status || "";
        const type = p.type || "";
        const statusValid = STATUSES.includes(status);
        const typeValid = TYPES.includes(type);
        if (!statusValid) {
            push(p, "invalid-status", status
                ? "Status \"" + status + "\" is not one of " + STATUSES.join(", ") + "."
                : "Missing Status; it must be one of " + STATUSES.join(", ") + ".");
        }
        if (!typeValid) {
            push(p, "invalid-type", type
                ? "Type \"" + type + "\" is not one of the 8 valid types."
                : "Missing Type; it must be one of the 8 valid types.");
        }
        if (statusValid && typeValid) {
            if (OFF_SITE_TYPES.includes(type) && (status === "SHIPPED_TEST" || status === "PUBLISHED")) {
                push(p, "status-type-mismatch", type + " proposals never use " + status + " (use OWNER_DONE when the owner steps are done).");
            } else if (!OFF_SITE_TYPES.includes(type) && status === "OWNER_DONE") {
                push(p, "status-type-mismatch", status + " is only for off-site and tracker-task proposals, not " + type + ".");
            }
        }

        if (!GOAL_METRICS.includes(p.goalMetric || "")) {
            push(p, "invalid-goal-metric", (p.goalMetric
                ? "Goal Metric \"" + p.goalMetric + "\""
                : "Missing Goal Metric") + " must be clicks, conversions, or none.");
        }
        // A Summary of only HTML tags (after comment masking) is empty.
        const summaryText = String(p.summary || "").replace(/<[^>]*>/g, "").trim();
        if (!summaryText) {
            push(p, "empty-summary", "## Summary is missing or empty (HTML tags alone do not count).");
        }

        if (status === "REJECTED") {
            const reason = p.fields && p.fields["Rejected Reason"] ? String(p.fields["Rejected Reason"]).trim() : "";
            const ok = /^false positive:/i.test(reason) || /^duplicate of \d+:/i.test(reason) || /^out of scope:/i.test(reason);
            if (!ok) {
                push(p, "rejected-reason", "REJECTED needs a Rejected Reason starting with \"false positive:\", \"duplicate of NNN:\", or \"out of scope:\".");
            }
        }

        if (type === "tracker-task") {
            const trackerType = p.fields && p.fields["Tracker Type"] ? String(p.fields["Tracker Type"]).trim() : "";
            const ok = TRACKER_TYPES.some(t => t.toLowerCase() === trackerType.toLowerCase());
            if (!ok) {
                push(p, "invalid-tracker-type", "tracker-task needs a valid Tracker Type (" + TRACKER_TYPES.join(", ") + ").");
            }
        }
        if (OFF_SITE_TYPES.includes(type)) {
            const scoped = p.fields && p.fields["Scoped Files"] ? String(p.fields["Scoped Files"]).trim() : "";
            if (scoped.toUpperCase() !== "N/A") {
                push(p, "scoped-files", type + " proposals must have Scoped Files: N/A.");
            }
            const ownerSteps = p.fields && p.fields["Owner steps"] ? String(p.fields["Owner steps"]).trim() : "";
            if (!ownerSteps) {
                push(p, "owner-steps", type + " proposals must have Owner steps.");
            }
        }

        // Malformed reference tokens (e.g. "1000", "abc") are findings, and a
        // well-formed id that does not exist is unknown. Nothing is dropped.
        for (const bad of p.malformedRefs || []) {
            push(p, "invalid-" + bad.field.toLowerCase().replace(/\s+/g, "-") + "-ref",
                bad.field + " token \"" + bad.token + "\" is not a 3-digit proposal id (use \"none\" or NNN ids).");
        }
        const refs = [
            ["Depends on", p.dependsOn || [], "unknown-depends-on"],
            ["Supersedes", p.supersedes || [], "unknown-supersedes"],
            ["Reverts", p.reverts || [], "unknown-reverts"]
        ];
        for (const [label, ids, rule] of refs) {
            for (const ref of ids) {
                if (!idSet.has(ref)) push(p, rule, label + " refers to proposal " + ref + ", which does not exist in proposals/.");
            }
        }

        if (PUBLISHED_STATUSES.includes(status) && !validDate(p.published)) {
            push(p, "published-date", status + " needs a Published date in YYYY-MM-DD form.");
        }
    }

    cycleFindings(proposals, push);
    return findings;
}

function normalizeId(id) {
    const s = String(id === undefined || id === null ? "" : id).trim().replace(/^#/, "");
    return /^\d+$/.test(s) ? s.padStart(3, "0") : s;
}

// The same rule as the growth-execute entry gate (AGENTS.md HITL lane 3).
// Duplicate ids refuse: an id that resolves to more than one file can never be
// executed or relied on as a dependency. Malformed reference tokens block too.
function canExecute(list, id, profileConfirmedAt, strategyConfirmedAt) {
    const want = normalizeId(id);
    const proposals = Array.isArray(list) ? list : [];
    const counts = countsById(proposals);
    const byId = byIdMap(proposals);
    const proposal = byId.get(want);
    const reasons = [];
    if (!proposal) {
        return { ok: false, reasons: ["Proposal " + (want || "(empty)") + " not found in proposals/."] };
    }
    if (counts.get(want) > 1) {
        reasons.push("Proposal " + want + " is duplicated in proposals/ (" + counts.get(want) + " files share id " + want + "); fix the duplicate ids first.");
    }
    if (proposal.headerProblem) {
        reasons.push("Proposal " + want + " header cannot be read safely: " + proposal.headerProblem);
    } else if (proposal.status !== "APPROVED") {
        reasons.push("Proposal " + want + " is " + (proposal.status || "missing its Status") + ", not APPROVED.");
    }
    if (OFF_SITE_TYPES.includes(proposal.type)) {
        reasons.push("Proposal " + want + " is a " + proposal.type + " proposal; growth-execute only runs on-site proposals.");
    } else if (!TYPES.includes(proposal.type)) {
        reasons.push("Proposal " + want + " has a missing or invalid Type" + (proposal.type ? " \"" + proposal.type + "\"" : "") + ".");
    }
    if (proposal.stale !== null && proposal.stale !== undefined) {
        reasons.push("Proposal " + want + " is stale" + (proposal.stale ? ": " + proposal.stale : "") + ".");
    }
    for (const bad of proposal.malformedRefs || []) {
        reasons.push("Proposal " + want + " has a malformed " + bad.field + " token \"" + bad.token + "\" (use \"none\" or 3-digit proposal ids).");
    }
    for (const depId of proposal.dependsOn || []) {
        if (counts.get(depId) > 1) {
            reasons.push("Proposal " + want + " depends on " + depId + ", which is duplicated in proposals/ (" + counts.get(depId) + " files share id " + depId + ").");
            continue;
        }
        const dep = byId.get(depId);
        if (!dep) {
            reasons.push("Proposal " + want + " depends on " + depId + ", which does not exist in proposals/.");
        } else if (!DONE_DEPENDENCY_STATUSES.includes(dep.status)) {
            reasons.push("Proposal " + want + " depends on " + depId + ", which is " + (dep.status || "missing its Status") +
                " (must be SHIPPED_TEST, PUBLISHED, MEASURED, or OWNER_DONE).");
        }
    }
    const profile = cleanValue(profileConfirmedAt);
    const strategy = cleanValue(strategyConfirmedAt);
    if (!profile) reasons.push("Profile confirmedAt is missing (.palsync/growth-profile.json).");
    if (!strategy) reasons.push("Strategy confirmedAt is missing (STRATEGY.md Profile confirmedAt).");
    if (profile && strategy && profile !== strategy) {
        reasons.push("Profile confirmedAt " + profile + " does not match Strategy confirmedAt " + strategy + "; run seo-direction first.");
    }
    return { ok: reasons.length === 0, reasons };
}

// --- AuditHelm finding-write guard (spec 58) --------------------------------
// The `- **AuditHelm Finding:**` value names findings only in the documented
// entry format (templates/PROPOSAL.template.md): `none`, or one entry per
// finding as `<findingId> (<reqId>, <priority>)`, with split proposals adding
// `(part N/M)` after the same id. An entry's leading token is the finding id:
// digits with an optional `#` (the `#123` display form `audithelm_triage`
// prints), optionally worded `finding <id>`, followed by a parenthetical. A
// bare number anywhere else (explanatory text such as `related to 42` or
// `see 42`) is not an entry and never authorizes an update. Malformed
// remainder after a valid entry is rejected: the whole value must consist of
// entries separated by spaces, commas, or semicolons, so a stray trailing
// number cannot ride along. Digits inside a parenthetical (reqId, priority,
// or part marker) never count. `none` names nothing. Canonical decimal
// strings only (no Number conversion): an id above Number.MAX_SAFE_INTEGER
// must compare exactly.
function parseAuditHelmFindingIds(value) {
    const raw = cleanValue(value);
    if (!raw) return [];
    // Entries may be wrapped in backticks by header parsing quirks; strip them.
    const s = raw.replace(/`/g, " ").replace(/\s+/g, " ").trim();
    if (!s || /^none$/i.test(s)) return [];
    const ids = [];
    let rest = s;
    const entryRe = /^(?:finding\s+)?#?(\d+)\s*\(\s*[^),\s][^),]*,\s*[^),\s][^),]*\)(?:\s*\(part\s+\d+\s*\/\s*\d+\))?\s*(?:[,;]\s*)?/i;
    while (rest.length) {
        const m = entryRe.exec(rest);
        if (!m) return [];
        ids.push(m[1].replace(/^0+(?=\d)/, ""));
        rest = rest.slice(m[0].length).trim();
    }
    return ids.length ? ids : [];
}

// Load a workspace's proposals with realpath containment via the one guarded
// loader: the proposals directory and every loaded file must resolve inside
// the workspace, so a symlinked proposal from outside cannot satisfy the
// guard. A missing directory still fails (never a silent clean pass) — the
// guarded loader reports it with the same "does not exist or cannot be read"
// text callers match on, using the lexical proposals dir.
function loadProposalsInWorkspace(workspaceDir) {
    const ws = workspaceDir || process.cwd();
    const dir = proposalsDirOf(ws);
    const wsReal = realpathOf(ws);
    const dirReal = realpathOf(dir);
    if (!dirReal) {
        // Missing directory: let the guarded loader produce the precise
        // missing-dir error (its containment check passes lexically inside).
        throw new ProposalsError("Proposals directory does not exist or cannot be read: " + dir + " (ENOENT)");
    }
    if (!wsReal || !isPathInsideDir(wsReal, dirReal)) {
        throw new ProposalsError("Proposals directory escapes the workspace: " + dir + " resolves outside " + ws + ".");
    }
    return loadProposalsGuarded(dirReal, wsReal);
}

// The optional `proposalId` guard on `audithelm_update_finding` (spec 58):
// the named proposal must exist (once), be APPROVED, and name this findingId
// in its AuditHelm Finding line, and the change may only set status
// "In progress" and/or a note — never assignee or dismissReason. Pure check
// over an already-loaded list; the adapters load via loadProposalsInWorkspace
// and refuse with `invalid_input` before any network call.
function checkUpdateFindingProposal(list, input) {
    const args = input || {};
    const proposalId = args.proposalId;
    if (typeof proposalId !== "string" || !/^\d{3}$/.test(proposalId)) {
        return { ok: false, reason: "proposalId must be a 3-digit proposal id (NNN), got: " + (proposalId == null ? "(missing)" : JSON.stringify(String(proposalId))) + "." };
    }
    const matches = (Array.isArray(list) ? list : []).filter(p => p && p.id && normalizeId(p.id) === proposalId);
    if (matches.length === 0) {
        return { ok: false, reason: "Proposal " + proposalId + " does not exist in proposals/." };
    }
    if (matches.length > 1) {
        return { ok: false, reason: "Proposal " + proposalId + " is duplicated in proposals/ (" + matches.length + " files share id " + proposalId + "); fix the duplicate ids first." };
    }
    const proposal = matches[0];
    if (proposal.headerProblem) {
        return { ok: false, reason: "Proposal " + proposalId + " header cannot be read safely: " + proposal.headerProblem };
    }
    if (proposal.status !== "APPROVED") {
        return { ok: false, reason: "Proposal " + proposalId + " is " + (proposal.status || "missing its Status") + ", not APPROVED." };
    }
    if (args.assignee != null) {
        return { ok: false, reason: "A proposalId call may not set assignee; only status In progress and/or a note are allowed." };
    }
    if (args.dismissReason != null) {
        return { ok: false, reason: "A proposalId call may not set dismissReason; only status In progress and/or a note are allowed." };
    }
    if (args.note != null && !String(args.note).trim()) {
        return { ok: false, reason: "A proposalId call may not send a blank note; give a non-empty note or omit it." };
    }
    if (args.status != null && args.status !== "In progress") {
        return { ok: false, reason: "A proposalId call may only set status In progress, not " + JSON.stringify(String(args.status)) + "." };
    }
    const named = parseAuditHelmFindingIds(proposal.fields ? proposal.fields["AuditHelm Finding"] : "");
    const findingKey = /^\d+$/.test(String(args.findingId)) ? String(args.findingId).replace(/^0+(?=\d)/, "") : String(args.findingId);
    if (!named.includes(findingKey)) {
        return { ok: false, reason: "Proposal " + proposalId + " does not name finding " + args.findingId + " in its AuditHelm Finding line." };
    }
    return { ok: true, reason: null };
}

function proposalsDirOf(workspaceDir) {
    const ws = workspaceDir || process.cwd();
    const direct = path.join(ws, "proposals");
    try {
        if (fs.statSync(direct).isDirectory()) return direct;
    } catch (err) { /* fall through */ }
    if (path.basename(ws) === "proposals") return ws;
    return direct;
}

function readProfileConfirmedAt(workspaceDir) {
    try {
        const parsed = JSON.parse(fs.readFileSync(path.join(workspaceDir || process.cwd(), ".palsync", "growth-profile.json"), "utf8"));
        const value = parsed && parsed.confirmedAt ? String(parsed.confirmedAt).trim() : "";
        return value || null;
    } catch (err) {
        return null;
    }
}

// The stamp lives in the header, before the first `## ` heading (see
// templates/STRATEGY.template.md). Only those header lines are read: a mention
// inside a later section (quoted, discussed, or inside a fence/comment) must
// not satisfy the gate.
function readStrategyConfirmedAt(workspaceDir) {
    try {
        const text = fs.readFileSync(path.join(workspaceDir || process.cwd(), "STRATEGY.md"), "utf8");
        const read = readHeader(text);
        if (read.problem) return null;
        const header = read.lines.join("\n");
        const labelled = /\*\*Profile confirmedAt:\*\*\s*`?([^\s`|(]+)`?/.exec(header);
        if (labelled) return labelled[1];
        const plain = /Profile confirmedAt:\s*`?([^\s`|(]+)`?/.exec(header);
        return plain ? plain[1] : null;
    } catch (err) {
        return null;
    }
}

module.exports = {
    STATUSES,
    TYPES,
    OFF_SITE_TYPES,
    GOAL_METRICS,
    TRACKER_TYPES,
    DONE_DEPENDENCY_STATUSES,
    ProposalsError,
    parseRefTokens,
    parseProposal,
    parseAuditHelmFindingIds,
    loadProposals,
    loadProposalsGuarded,
    loadProposalsInWorkspace,
    checkUpdateFindingProposal,
    validateProposals,
    canExecute,
    proposalsDirOf,
    readProfileConfirmedAt,
    readStrategyConfirmedAt,
    maskIgnored
};
