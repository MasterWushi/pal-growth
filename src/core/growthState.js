"use strict";
// Read-only growth state (spec 54): the profile-stamp check, the proposals
// due for measurement, and forecast calibration. Same deterministic rules the
// skills name; this module reads workspace files only (no caller-supplied
// stamps) and reuses loadProposals from spec 53. No network, no writes.
// Callers may pass an already-loaded proposals list (the MCP tools do, so an
// explicit `dir` is honoured instead of rescanning the workspace root). A
// missing proposals directory is a fresh workspace for due/calibration:
// { due: [], warnings: [missing-dir] } / {} plus a warning, never an error
// (validate/can-execute keep the error). Unreadable files inside an existing
// directory still throw ProposalsError.
const fs = require("fs");
const path = require("path");
const {
    loadProposalsGuarded,
    proposalsDirOf,
    readProfileConfirmedAt,
    readStrategyConfirmedAt,
    maskIgnored,
    ProposalsError
} = require("./proposals");

const DEFAULT_MEASURE_AFTER_DAYS = 28;

function profileStamp(ws) {
    const workspaceDir = ws || process.cwd();
    assertStampFilesInside(workspaceDir);
    const profileConfirmedAt = readProfileConfirmedAt(workspaceDir);
    const strategyConfirmedAt = readStrategyConfirmedAt(workspaceDir);
    let reason = null;
    if (!profileConfirmedAt) {
        reason = "Profile confirmedAt is missing (.palsync/growth-profile.json).";
    } else if (!strategyConfirmedAt) {
        reason = "Strategy confirmedAt is missing (STRATEGY.md Profile confirmedAt).";
    } else if (profileConfirmedAt !== strategyConfirmedAt) {
        reason = "Profile confirmedAt " + profileConfirmedAt + " does not match Strategy confirmedAt " + strategyConfirmedAt + "; run seo-direction first.";
    }
    return {
        profileConfirmedAt,
        strategyConfirmedAt,
        match: reason === null,
        reason
    };
}

function validDate(value) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value === undefined || value === null ? "" : value).trim());
    if (!m) return false;
    const year = Number(m[1]), month = Number(m[2]), day = Number(m[3]);
    const date = new Date(Date.UTC(year, month - 1, day));
    return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function dateMs(value) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value === undefined || value === null ? "" : value).trim());
    if (!m) return null;
    return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function todayString(today) {
    if (today === undefined || today === null || today === "") {
        const now = new Date();
        const y = now.getFullYear();
        const mo = String(now.getMonth() + 1).padStart(2, "0");
        const d = String(now.getDate()).padStart(2, "0");
        return y + "-" + mo + "-" + d;
    }
    const s = String(today).trim();
    if (!validDate(s)) throw new ProposalsError("today must be a YYYY-MM-DD date, got: " + s);
    return s;
}

// Measure After is free text. Accept only a complete non-negative integer
// token directly before "day" (28 days, 7-day, 1 day): the integer must not be
// glued to a larger digit run ("2x28 days" is not 28) or a decimal ("2.5
// days" is not 5). Anything else is unparseable (null -> 28 days + warning).
function parseMeasureAfterDays(value) {
    const s = String(value === undefined || value === null ? "" : value);
    const m = /(?<![\d.\w-])(\d+)\s*(?:-|\s)?\s*days?\b/i.exec(s);
    return m ? Number(m[1]) : null;
}

// Indent width in columns (tab stops of 4), mirroring proposals.js so a tab
// and spaces measure the same way indented code is written. A `Next Check`
// on a line indented 4+ columns outside a list item is indented code (an
// example), never the real field; list-item content is exempt because list
// items legitimately carry content at 2+ columns and the marker plus its
// content live together on the field line itself.
function indentColumns(line) {
    const lead = /^[ \t]*/.exec(line)[0];
    let col = 0;
    for (const ch of lead) col += ch === "\t" ? 4 - (col % 4) : 1;
    return col;
}

// The raw masked lines of a proposal's `## Measurement` section, with their
// real indentation. parseProposal's sections are trimmed as a whole string,
// which strips the indent of the section's first line, so an indented-code
// example on that line is indistinguishable from a real field there. When the
// proposal carries its file (every guarded load does), re-read that file
// (realpath inside `ws` when given, regular file only — never a FIFO) and
// mask it again exactly as the parser does, giving the untrimmed lines. A
// proposal without a readable file (synthetic or already-loaded fixtures)
// falls back to the parsed section.
function measurementLinesOf(proposal, ws) {
    if (proposal && proposal.file) {
        try {
            const fileReal = ws ? assertFileInside(ws, proposal.file, "Proposal file") : realpathOf(proposal.file);
            if (fileReal && fs.statSync(fileReal).isFile()) {
                const masked = maskIgnored(fs.readFileSync(fileReal, "utf8").split(/\r\n|\r|\n/));
                const lines = [];
                let inside = false;
                for (const line of masked) {
                    const heading = /^##[ \t]+(.+?)[ \t]*$/.exec(line);
                    if (heading) {
                        inside = heading[1].trim() === "Measurement";
                        continue;
                    }
                    if (inside) lines.push(line);
                }
                return lines;
            }
        } catch (err) {
            // An escape refusal is a usage error, never a silent fallback.
            if (err instanceof ProposalsError) throw err;
        }
    }
    const section = proposal && proposal.sections ? proposal.sections.Measurement : null;
    return section ? String(section).split("\n") : null;
}

function nextCheckOf(proposal, ws) {
    // The section lines are masked (fenced code and HTML comments blanked).
    // Read `Next Check` only as a real field line: the label starts the line
    // (optionally after a list marker), never mid-sentence. A line indented
    // 4+ columns that is not inside a list item is indented code, so an
    // example there (for example `Next Check: 2099-01-01`) can never override
    // the date rule, in either direction.
    const lines = measurementLinesOf(proposal, ws);
    if (!lines) return null;
    let inList = false;
    for (const line of lines) {
        if (!line.trim()) continue;
        const ind = indentColumns(line);
        const list = /^[-+*]|\d{1,9}[.)]/.test(line.trimStart());
        // A non-blank line shallower than the item text ends the list. Item
        // text starts two columns past the marker; a continuation indented to
        // that column stays inside the item, anything shallower leaves it.
        if (inList && !list && ind < 2) inList = false;
        if (list) inList = true;
        if (!inList && ind >= 4) continue;
        const text = line.trimStart();
        const field = /^(?:[-+*]\s+|\d{1,9}[.)]\s+)?(?:\*\*)?Next Check(?:\*\*)?:\s*`?(\d{4}-\d{2}-\d{2})`?/.exec(text);
        if (field && validDate(field[1])) return field[1];
    }
    return null;
}

// Load through the one guarded loader: every proposal file's realpath is
// confirmed inside the workspace and a regular file BEFORE it is opened, so
// a symlinked proposal from outside is refused without being read and a FIFO
// is never opened. A missing directory still fails with the "does not exist
// or cannot be read" text loadForState matches on.
function loadWorkspaceProposals(ws) {
    const workspaceDir = ws || process.cwd();
    const dir = proposalsDirOf(workspaceDir);
    const wsReal = realpathOf(workspaceDir);
    const dirReal = realpathOf(dir);
    if (!dirReal) {
        throw new ProposalsError("Proposals directory does not exist or cannot be read: " + dir + " (ENOENT)");
    }
    return loadProposalsGuarded(dirReal, wsReal);
}

function realpathOf(p) {
    try { return fs.realpathSync(p); } catch (err) { return null; }
}

function isInside(parent, child) {
    if (!parent || !child) return false;
    const rel = path.relative(parent, child);
    return rel === "" || (!rel.startsWith(".." + path.sep) && rel !== ".." && !path.isAbsolute(rel));
}

// Realpath containment for individual files (not only directories): a
// symlinked profile, STRATEGY.md, or proposal file must resolve inside the
// workspace, otherwise its content comes from outside and must be refused.
// A missing file is not an escape (the caller reports it as missing); an
// existing file resolving outside `ws` throws ProposalsError. Returns the
// realpath when the file exists and is contained, else null.
function assertFileInside(ws, file, label) {
    const wsReal = realpathOf(ws || process.cwd());
    const fileReal = realpathOf(file);
    if (!fileReal) return null;
    if (!wsReal || !isInside(wsReal, fileReal)) {
        throw new ProposalsError((label || "File") + " escapes the workspace: " + file + " resolves outside " + (ws || process.cwd()));
    }
    return fileReal;
}

// The two stamp files every state check reads, plus each loaded proposal
// file, must stay inside the workspace after realpath resolution.
function assertStampFilesInside(ws) {
    const workspaceDir = ws || process.cwd();
    assertFileInside(workspaceDir, path.join(workspaceDir, ".palsync", "growth-profile.json"), "Profile file");
    assertFileInside(workspaceDir, path.join(workspaceDir, "STRATEGY.md"), "STRATEGY.md");
}

function assertListFilesInside(ws, list) {
    for (const p of list || []) {
        if (p && p.file) assertFileInside(ws, p.file, "Proposal file");
    }
}

// True when the workspace has no proposals directory at all (fresh workspace).
// due/calibration treat that as an empty result with a warning; validate and
// can-execute keep it an error. An explicit nonexistent `dir` never reaches
// here — the MCP/CLI layer refuses it before loading.
function isMissingProposalsDir(ws) {
    try {
        return !fs.statSync(proposalsDirOf(ws || process.cwd())).isDirectory();
    } catch (err) {
        return true;
    }
}

// Missing proposals directory (fresh workspace): due lists nothing and
// calibration counts nothing, with one warning, instead of throwing. Only a
// genuinely missing directory is tolerated; an unreadable/invalid path still
// surfaces through the guarded loader. `listOverride` lets callers that
// already loaded a resolved `dir` (MCP) pass it in instead of rescanning the
// root.
function missingDirWarning(ws) {
    return {
        id: null,
        message: "Proposals directory does not exist yet (" + proposalsDirOf(ws || process.cwd()) + "); treating this as a fresh workspace with no proposals."
    };
}

// A pre-loaded list (listOverride, from the MCP resolver) was already loaded
// through the guarded loader inside the workspace. The post-load
// assertListFilesInside calls in dueForMeasurement/calibration stay as a
// second line of defence for any other caller.
function loadForState(ws, listOverride) {
    if (Array.isArray(listOverride)) return { list: listOverride, missingWarning: null };
    try {
        return { list: loadWorkspaceProposals(ws), missingWarning: null };
    } catch (err) {
        if (err instanceof ProposalsError && /does not exist or cannot be read/.test(err.message)) {
            return { list: [], missingWarning: missingDirWarning(ws) };
        }
        throw err;
    }
}

// Returns { due: [ids], warnings: [{id, message}], today } — `due` is the ids
// list the reminder prints; warnings cover unparseable Measure After values,
// missing/malformed Published dates, and a missing proposals directory.
// A proposal with a valid `## Measurement` `Next Check:` date is due only
// on/after that date (it overrides the Published + Measure After rule in both
// directions); without one, the date rule decides.
// `listOverride` (a pre-loaded proposals list) takes precedence over `ws`.
function dueForMeasurement(ws, today, listOverride) {
    const todayDate = todayString(today);
    const todayMs = dateMs(todayDate);
    assertStampFilesInside(ws);
    const loaded = loadForState(ws, listOverride);
    assertListFilesInside(ws, loaded.list);
    const list = loaded.list;
    const due = [];
    const warnings = [];
    if (loaded.missingWarning) warnings.push(loaded.missingWarning);
    for (const p of list) {
        if (!p || !p.id) continue;
        const nextCheck = nextCheckOf(p, ws);
        const isDueByNextCheck = nextCheck !== null && dateMs(nextCheck) <= todayMs;
        let isDue = false;
        if (p.status === "PUBLISHED" || p.status === "OWNER_DONE") {
            const published = String(p.published || "").trim();
            if (validDate(published)) {
                const measureAfter = p.fields ? p.fields["Measure After"] : "";
                const days = parseMeasureAfterDays(measureAfter);
                let effectiveDays = days;
                if (days === null) {
                    effectiveDays = DEFAULT_MEASURE_AFTER_DAYS;
                    warnings.push({
                        id: p.id,
                        message: "Proposal " + p.id + " has an unparseable Measure After (" +
                            (measureAfter ? "\"" + measureAfter + "\"" : "missing") +
                            "); using the default 28 days."
                    });
                }
                if (todayMs >= dateMs(published) + effectiveDays * 86400000) isDue = true;
            } else {
                // A shipped proposal without a usable publish date can never
                // become due by the date rule; say so instead of staying silent.
                warnings.push({
                    id: p.id,
                    message: "Proposal " + p.id + " is " + p.status + " but has a missing or malformed Published date (" +
                        (published ? "\"" + published + "\"" : "missing") +
                        "); it cannot become due by date until Published is fixed."
                });
            }
        }
        // A valid Next Check date overrides the date rule in both directions:
        // after an inconclusive re-check, a proposal is due only on/after its
        // Next Check, never earlier just because Published + Measure After
        // has passed. Without a valid Next Check the date rule decides.
        if (nextCheck !== null ? isDueByNextCheck : isDue) due.push(p.id);
    }
    return { due, warnings, today: todayDate };
}

// Latest `Calibration` row per Type inside the `## 7. Decision Log` section
// of STRATEGY.md only. Rows look like:
// `Date | Calibration | <Type>: X/Y forecasts accurate | -`. The same masking
// as proposals.js applies (HTML comments / fenced code are ignored), and rows
// quoted in other sections never count. The section runs from its `## `
// heading until the next `## ` heading (or end of file).
function latestCalibrationRows(ws) {
    const workspaceDir = ws || process.cwd();
    // Null-prototype: a Type literally named __proto__ stays an ordinary key.
    const rows = Object.create(null);
    let text;
    try {
        text = fs.readFileSync(path.join(workspaceDir, "STRATEGY.md"), "utf8");
    } catch (err) {
        return rows;
    }
    // Same masking as proposals.js (comments/fences blanked, lines kept).
    const lines = maskIgnored(text.split(/\r\n|\r|\n/));
    let inLog = false;
    for (const line of lines) {
        if (/^##[ \t]+/.test(line)) {
            inLog = /^##[ \t]+7\.[ \t]+Decision Log\b/.test(line);
            continue;
        }
        if (!inLog) continue;
        const m = /^\s*\|?\s*\d{4}-\d{2}-\d{2}\s*\|\s*Calibration\s*\|\s*([A-Za-z0-9_-]+):\s*(\d+)\s*\/\s*(\d+)\s+forecasts accurate\s*\|/.exec(line) ||
            /Calibration\s*\|\s*([A-Za-z0-9_-]+):\s*(\d+)\s*\/\s*(\d+)\s+forecasts accurate/.exec(line);
        if (!m) continue;
        const type = m[1];
        const accurate = Number(m[2]);
        const measured = Number(m[3]);
        // Latest row wins: later lines overwrite earlier ones.
        rows[type] = { accurate, measured };
    }
    return rows;
}


// Per-Type calibration. Prefers the `Forecast Accurate` label on MEASURED
// proposals (yes counts accurate, no counts measured-not-accurate, n/a is
// skipped). Label presence is tracked separately from counted outcomes: the
// Decision Log fallback applies only when NO proposal of a Type carries the
// label at all. An n/a-only Type therefore reports measured 0 with adjust 0
// (source "proposals"), never the stale log row.
// Return: { byType, warnings } — byType is a null-prototype object keyed by
// Type. A missing proposals directory yields {} plus one warning (fresh
// workspace). `listOverride` (a pre-loaded list) replaces loading from `ws`.
function calibration(ws, listOverride) {
    assertStampFilesInside(ws);
    const loaded = loadForState(ws, listOverride);
    assertListFilesInside(ws, loaded.list);
    const list = loaded.list;
    const byType = Object.create(null);
    for (const p of list) {
        if (!p || p.status !== "MEASURED") continue;
        const type = String(p.type || "").trim();
        if (!type) continue;
        const hasLabel = !!(p.fields && Object.prototype.hasOwnProperty.call(p.fields, "Forecast Accurate"));
        const label = hasLabel ? String(p.fields["Forecast Accurate"]).trim().toLowerCase() : null;
        if (!byType[type]) byType[type] = { accurate: 0, measured: 0, adjust: 0, source: "proposals", labelled: 0 };
        const entry = byType[type];
        if (hasLabel) entry.labelled += 1;
        if (label === "yes" || label === "no") {
            entry.measured += 1;
            if (label === "yes") entry.accurate += 1;
        }
        // n/a: the label exists but is not counted in X/Y.
    }
    const fallback = latestCalibrationRows(ws);
    for (const type of Object.keys(fallback)) {
        if (!byType[type]) {
            byType[type] = { accurate: 0, measured: 0, adjust: 0, source: "decision-log", labelled: 0 };
        }
    }
    for (const type of Object.keys(byType)) {
        const entry = byType[type];
        if (entry.labelled === 0) {
            const row = fallback[type];
            if (row) {
                entry.accurate = row.accurate;
                entry.measured = row.measured;
                entry.source = "decision-log";
            }
        }
        entry.adjust = entry.measured >= 3 && entry.accurate / entry.measured < 0.5 ? -1 : 0;
        delete entry.labelled;
    }
    return { byType, warnings: loaded.missingWarning ? [loaded.missingWarning] : [] };
}

module.exports = {
    profileStamp,
    dueForMeasurement,
    calibration,
    parseMeasureAfterDays,
    latestCalibrationRows,
    assertFileInside,
    assertStampFilesInside,
    assertListFilesInside,
    isMissingProposalsDir,
    DEFAULT_MEASURE_AFTER_DAYS
};
