"use strict";
// Read-only growth proposal tools (spec 53, review fixes). Same deterministic
// rules as `pal-growth proposals validate|can-execute`; the skill entry gates
// call these instead of re-reading proposal files by eye. New tool family: no
// audithelm_* or pal_seo_* tool changes.
//
// Workspace binding: both tools are bound to the configured workspace
// (ctx.workspaceDir, which the server sets from PAL_GROWTH_WORKSPACE /
// PALSYNC_WORKSPACE / cwd at startup). An explicit `dir` is resolved like the
// CLI (proposalsDirOf(workspaceDir), or the path itself when it already ends
// in proposals/) and must stay inside the workspace after realpath resolution
// — symlinks that escape the workspace are rejected. Profile stamps are
// always read from the workspace files; callers cannot inject them.
// Missing/unreadable proposals directories surface as tool errors, never a
// clean pass; an existing but empty proposals directory validates clean.
const fs = require("fs");
const path = require("path");
const { z } = require("zod");
const {
    loadProposals, validateProposals, canExecute,
    proposalsDirOf, readProfileConfirmedAt, readStrategyConfirmedAt,
    ProposalsError
} = require("../core/proposals");

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };

function workspaceOf(ctx) {
    return (ctx && ctx.workspaceDir) || process.env.PAL_GROWTH_WORKSPACE || process.env.PALSYNC_WORKSPACE || process.cwd();
}

function realpathOf(p) {
    try { return fs.realpathSync(p); } catch (err) { return null; }
}

function isInside(parent, child) {
    if (!parent || !child) return false;
    const rel = path.relative(parent, child);
    return rel === "" || (!rel.startsWith(".." + path.sep) && rel !== ".." && !path.isAbsolute(rel));
}

// Resolve the proposals directory for a call and load it. Throws ProposalsError
// (a usage-level refusal) when the workspace is missing, `dir` escapes it, or
// the directory cannot be read. The returned workspaceDir is the realpath of
// the configured workspace, used for the stamp files.
function resolveLoad(ctx, args) {
    const workspaceDir = workspaceOf(ctx);
    const wsReal = realpathOf(workspaceDir);
    if (!wsReal) {
        throw new ProposalsError("Workspace does not exist or cannot be read: " + workspaceDir);
    }
    let dir;
    if (args && args.dir) {
        const given = path.resolve(wsReal, String(args.dir));
        dir = proposalsDirOf(given);
    } else {
        dir = proposalsDirOf(workspaceDir);
    }
    const dirReal = realpathOf(dir);
    if (!dirReal) {
        // Missing directory: let loadProposals raise the precise error, but
        // still confirm the lexical path stays inside the workspace first.
        if (!isInside(wsReal, path.resolve(dir))) {
            throw new ProposalsError("Proposals dir escapes the workspace: " + dir + " is outside " + workspaceDir);
        }
        return { workspaceDir: wsReal, list: loadProposals(dir) };
    }
    if (!isInside(wsReal, dirReal)) {
        throw new ProposalsError("Proposals dir escapes the workspace: " + dir + " resolves outside " + workspaceDir);
    }
    return { workspaceDir: wsReal, list: loadProposals(dirReal) };
}

function errorResult(err) {
    const message = err && err.message ? err.message : String(err);
    return { ok: false, error: message, toolError: true, isError: true, message };
}

function result(value) {
    return Object.assign({}, value, { message: JSON.stringify(value) });
}

const GROWTH_TOOLS = [
    {
        name: "growth_proposals_validate",
        title: "Validate growth proposals",
        description: "Deterministically validate proposals/*.md in the configured workspace: unique ids, Status/Type/Goal Metric values, Status allowed for its Type, REJECTED reason, Tracker Type and Owner steps for tracker-task/off-site, Depends on/Supersedes/Reverts references (every token parsed; malformed tokens are findings) and Depends on cycles, Published dates, and non-empty ## Summary. Read-only; reports one finding per broken rule (file, id, rule, message). A missing or unreadable proposals directory is an error, never a clean pass. Hygiene fixes stay with the caller skill.",
        annotations: READ_ONLY,
        needsCtx: false,
        inputShape: { dir: z.string().optional() },
        run(ctx, args = {}) {
            try {
                const { list } = resolveLoad(ctx, args);
                const findings = validateProposals(list);
                return result({ ok: findings.length === 0, checked: list.length, findings });
            } catch (err) {
                if (err && err.code === "PROPOSALS_USAGE") return errorResult(err);
                throw err;
            }
        }
    },
    {
        name: "growth_can_execute",
        title: "Check the growth-execute entry gate",
        description: "growth-execute entry gate for one proposal id in the configured workspace: ok only when it is APPROVED, its Type is on-site, it has no Stale line, every Depends on id is SHIPPED_TEST/PUBLISHED/MEASURED/OWNER_DONE (duplicate ids and malformed tokens refuse), and the profile and STRATEGY.md Profile confirmedAt stamps read from the workspace files are present and equal. Returns { ok, reasons[] }.",
        annotations: READ_ONLY,
        needsCtx: false,
        inputShape: {
            id: z.string(),
            dir: z.string().optional()
        },
        run(ctx, args = {}) {
            try {
                const { workspaceDir, list } = resolveLoad(ctx, args);
                const value = canExecute(list, args.id,
                    readProfileConfirmedAt(workspaceDir), readStrategyConfirmedAt(workspaceDir));
                return result(value);
            } catch (err) {
                if (err && err.code === "PROPOSALS_USAGE") return errorResult(err);
                throw err;
            }
        }
    }
];

module.exports = { GROWTH_TOOLS, resolveLoad, workspaceOf };
