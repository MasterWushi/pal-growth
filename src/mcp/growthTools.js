"use strict";
// Read-only growth proposal tools (spec 53, review fixes; spec 54 state tools;
// spec 55 measure band). Same deterministic rules as `pal-growth proposals
// validate|can-execute|stamp|due|calibration|band`; the skill entry gates call
// these instead of re-reading proposal files by eye. New tool family: no
// audithelm_* or pal_seo_* changes. growth_measure_band reads site-wide daily
// rows through the existing AuditHelm client (no new credentials); when the
// client is injected on the context it is used as-is, otherwise a client is
// built from the workspace config, and AuditHelm failures become toolErrors.
//
// Workspace binding: all tools are bound to the configured workspace
// (ctx.workspaceDir, which the server sets from PAL_GROWTH_WORKSPACE /
// PALSYNC_WORKSPACE / cwd at startup). An explicit `dir` is resolved like the
// CLI (proposalsDirOf(workspaceDir), or the path itself when it already ends
// in proposals/) and must stay inside the workspace after realpath resolution
// — symlinks that escape the workspace are rejected. Profile stamps are
// always read from the workspace files; callers cannot inject them.
// Missing/unreadable proposals directories surface as tool errors for
// validate/can-execute, never a clean pass; an existing but empty proposals
// directory validates clean. growth_measure_due/growth_calibration are the
// one exception: a fresh workspace with no proposals directory yet returns
// an empty result plus a warning (their core functions do the same when no
// explicit `dir` was given). An explicit `dir` that does not exist always
// throws. Individual files (profile, STRATEGY.md, each proposal file) must
// also resolve inside the workspace — symlinked files are checked by realpath.
const fs = require("fs");
const path = require("path");
const { z } = require("zod");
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

function audithelmClientFor(ctx, workspaceDir) {
    return (ctx && ctx.audithelmClient) ||
        createClient({ config: audithelmConfig(process.env, { workspaceDir }) });
}

function bandErrorResult(err) {
    const out = { ok: false, error: (err && err.code) || "error", toolError: true, isError: true, message: err && err.message ? err.message : String(err) };
    const wrapped = result(out);
    // Keep the machine-readable `error` code visible to the caller as well as
    // the JSON `message` the server displays.
    wrapped.error = out.error;
    return wrapped;
}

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
// With { tolerateMissingDir: true } (due/calibration only) a DEFAULT missing
// proposals directory yields an empty list instead of throwing; an EXPLICIT
// `dir` that does not exist always throws.
function resolveLoad(ctx, args, opts) {
    const tolerateMissingDir = !!(opts && opts.tolerateMissingDir);
    const explicit = !!(args && args.dir);
    const workspaceDir = workspaceOf(ctx);
    const wsReal = realpathOf(workspaceDir);
    if (!wsReal) {
        throw new ProposalsError("Workspace does not exist or cannot be read: " + workspaceDir);
    }
    let dir;
    if (explicit) {
        const given = path.resolve(wsReal, String(args.dir));
        dir = proposalsDirOf(given);
    } else {
        dir = proposalsDirOf(wsReal);
    }
    const dirReal = realpathOf(dir);
    if (!dirReal) {
        // Missing directory: still confirm the lexical path stays inside the
        // workspace first.
        if (!isInside(wsReal, path.resolve(dir))) {
            throw new ProposalsError("Proposals dir escapes the workspace: " + dir + " is outside " + workspaceDir);
        }
        if (tolerateMissingDir && !explicit) {
            return { workspaceDir: wsReal, list: [], missingDir: true };
        }
        // Explicit (or non-tolerating) missing dir: the guarded loader raises
        // the precise error — never silently fall back to the workspace root.
        throw new ProposalsError("Proposals directory does not exist or cannot be read: " + dir + " (ENOENT)");
    }
    if (!isInside(wsReal, dirReal)) {
        throw new ProposalsError("Proposals dir escapes the workspace: " + dir + " resolves outside " + workspaceDir);
    }
    // The guarded loader confirms each file's realpath inside the workspace
    // and that it is a regular file BEFORE opening it, so a symlinked
    // proposal from outside is refused without being read and a FIFO is
    // never opened.
    const list = loadProposalsGuarded(dirReal, wsReal);
    return { workspaceDir: wsReal, list };
}

function errorResult(err) {
    const message = err && err.message ? err.message : String(err);
    return { ok: false, error: message, toolError: true, isError: true, message };
}

// Build the envelope with a null-prototype object via Object.fromEntries, so
// a data key named "__proto__" (a calibration Type) stays an ordinary own
// property instead of mutating the prototype. The envelope `message` is set
// LAST, so it always carries the stable JSON text the server displays; a data
// key named "message" (a calibration Type) is preserved nested instead —
// callers never lose it (see growth_calibration's byType shape).
function result(value) {
    const entries = Object.entries(value || {});
    const out = Object.fromEntries(entries);
    Object.setPrototypeOf(out, null);
    out.message = JSON.stringify(value || {});
    return out;
}

// Resolve just the workspace (realpath), rejecting a dir that escapes it.
// For tools that read profile/STRATEGY files only (growth_profile_stamp),
// the proposals directory is not needed, so no proposals dir must exist.
// An explicit `dir` that does not exist throws — never a silent fallback to
// the workspace root (review item 10).
function resolveWorkspace(ctx, args) {
    const workspaceDir = workspaceOf(ctx);
    const wsReal = realpathOf(workspaceDir);
    if (!wsReal) {
        throw new ProposalsError("Workspace does not exist or cannot be read: " + workspaceDir);
    }
    if (args && args.dir) {
        const given = path.resolve(wsReal, String(args.dir));
        const dirReal = realpathOf(given);
        if (!dirReal) {
            if (!isInside(wsReal, path.resolve(given))) {
                throw new ProposalsError("Dir escapes the workspace: " + given + " is outside " + workspaceDir);
            }
            throw new ProposalsError("Dir does not exist: " + given + " is inside " + workspaceDir + " but cannot be read");
        }
        if (!isInside(wsReal, dirReal)) {
            throw new ProposalsError("Dir escapes the workspace: " + given + " resolves outside " + workspaceDir);
        }
        return dirReal;
    }
    return wsReal;
}

const GROWTH_TOOLS = [
    {
        name: "growth_proposals_validate",
        title: "Validate growth proposals",
        description: "Deterministically validate proposals/*.md: unique ids, Status/Type/Goal Metric, references, cycles, and Summary. Read-only; one finding per broken rule. A missing proposals directory is an error.",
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
        description: "growth-execute entry gate for one proposal id: ok only when APPROVED, on-site, no Stale line, dependencies shipped, and profile stamps match. Returns { ok, reasons[] }.",
        annotations: READ_ONLY,
        needsCtx: false,
        inputShape: {
            id: z.string(),
            dir: z.string().optional()
        },
        run(ctx, args = {}) {
            try {
                const { workspaceDir, list } = resolveLoad(ctx, args);
                assertStampFilesInside(workspaceDir);
                const value = canExecute(list, args.id,
                    readProfileConfirmedAt(workspaceDir), readStrategyConfirmedAt(workspaceDir));
                return result(value);
            } catch (err) {
                if (err && err.code === "PROPOSALS_USAGE") return errorResult(err);
                throw err;
            }
        }
    },
    {
        name: "growth_profile_stamp",
        title: "Check the profile stamp",
        description: "Read-only profile stamp check: compares confirmedAt in .palsync/growth-profile.json with STRATEGY.md Profile confirmedAt. Returns match and reason; stamps cannot be injected.",
        annotations: READ_ONLY,
        needsCtx: false,
        inputShape: { dir: z.string().optional() },
        run(ctx, args = {}) {
            try {
                const ws = resolveWorkspace(ctx, args);
                return result(profileStamp(ws));
            } catch (err) {
                if (err && err.code === "PROPOSALS_USAGE") return errorResult(err);
                throw err;
            }
        }
    },
    {
        name: "growth_measure_due",
        title: "List proposals due for measurement",
        description: "Read-only list of proposals due for measurement: PUBLISHED or OWNER_DONE proposals past Published plus Measure After; a valid Next Check date overrides that rule. Returns { due, warnings, today }.",
        annotations: READ_ONLY,
        needsCtx: false,
        inputShape: { dir: z.string().optional(), today: z.string().optional() },
        run(ctx, args = {}) {
            try {
                // Use the resolved `dir` list (never a workspace-root rescan).
                // A default missing proposals dir is a fresh workspace: the
                // core adds the warning and returns no due ids.
                const { workspaceDir, list, missingDir } = resolveLoad(ctx, args, { tolerateMissingDir: true });
                if (missingDir) {
                    // No list override: the core reloads the (missing) default
                    // dir and adds the fresh-workspace warning.
                    return result(dueForMeasurement(workspaceDir, args.today));
                }
                return result(dueForMeasurement(workspaceDir, args.today, list));
            } catch (err) {
                if (err && err.code === "PROPOSALS_USAGE") return errorResult(err);
                throw err;
            }
        }
    },
    {
        name: "growth_calibration",
        title: "Forecast calibration by proposal type",
        description: "Read-only forecast calibration per proposal Type: { accurate, measured, adjust, source } from Forecast Accurate labels on MEASURED proposals.",
        annotations: READ_ONLY,
        needsCtx: false,
        inputShape: { dir: z.string().optional() },
        run(ctx, args = {}) {
            try {
                // Use the resolved `dir` list (never a workspace-root rescan).
                // A default missing proposals dir is a fresh workspace: the
                // core adds the warning and returns no Types. The result is
                // nested under byType so a Type named `message`/`__proto__`
                // cannot clobber the envelope.
                const { workspaceDir, list, missingDir } = resolveLoad(ctx, args, { tolerateMissingDir: true });
                if (missingDir) {
                    // No list override: the core adds the fresh-workspace warning.
                    return result(calibration(workspaceDir));
                }
                return result(calibration(workspaceDir, list));
            } catch (err) {
                if (err && err.code === "PROPOSALS_USAGE") return errorResult(err);
                throw err;
            }
        }
    },
    {
        name: "growth_measure_band",
        title: "Calculate the measurement noise band",
        description: "Read-only noise band for a growth-measure verdict: scales after to beforeDays using site-wide daily clicks before published. Site-wide data only, never page data; AuditHelm failures return a toolError, never a guessed verdict.",
        annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true },
        needsCtx: false,
        inputShape: {
            before: z.number().nonnegative(),
            after: z.number().nonnegative(),
            beforeDays: z.number().int().positive(),
            afterDays: z.number().int().positive(),
            forecastDirection: z.enum(["up", "down", "unknown"]),
            published: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
            clientId: z.number().int().positive().optional(),
            k: z.number().positive().optional(),
            weeks: z.number().int().positive().optional(),
            minWeeks: z.number().int().positive().optional(),
            minVolume: z.number().nonnegative().optional(),
            dir: z.string().optional()
        },
        async run(ctx, args = {}) {
            try {
                const ws = resolveWorkspace(ctx, args);
                if (!isValidDate(args.published)) {
                    return bandErrorResult(new Error("published must be a valid YYYY-MM-DD date, got: " + args.published));
                }
                const client = audithelmClientFor(ctx, ws);
                const clientId = resolveClientId(args.clientId, ws);
                const options = {};
                if (args.k != null) options.k = args.k;
                if (args.weeks != null) options.weeks = args.weeks;
                if (args.minWeeks != null) options.minWeeks = args.minWeeks;
                if (args.minVolume != null) options.minVolume = args.minVolume;
                const { rows: siteDaily } = await siteDailyForBand(client, clientId, args.published, options);
                const value = measureBand({
                    before: args.before,
                    after: args.after,
                    beforeDays: args.beforeDays,
                    afterDays: args.afterDays,
                    forecastDirection: args.forecastDirection,
                    published: args.published,
                    siteDaily,
                    options
                });
                return result(Object.assign({}, value, { published: args.published, clientId }));
            } catch (err) {
                if (err && err.code === "PROPOSALS_USAGE") return errorResult(err);
                if (err && err.name === "AuditHelmError") return bandErrorResult(err);
                if (err instanceof TypeError) return bandErrorResult(err);
                throw err;
            }
        }
    }
];

module.exports = { GROWTH_TOOLS, resolveLoad, resolveWorkspace, workspaceOf, result };
