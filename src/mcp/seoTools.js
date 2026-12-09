"use strict";
// SEO MCP tools moved from palsync (see palsync plan 2026-12-08).
//
// pal_seo_audit audits the LAST-PUSHED render of a WEB pal. It runs inside a palsync workspace
// context (login + pal record + lock, built by palsync's src/mcp/context.js) because the preview
// plumbing it reuses needs that session; the pal-growth server acquires that context lazily.
// pal_seo_check is fully offline and needs only the workspace directory.
//
// Envelope formatting comes from palsync's shared envelope module (serializeEnvelope) so the
// result shape stays identical to every other pal tool.
const { z } = require("zod");
const { runSeoAudit } = require("../core/seoAudit");
const { runLocalSeo } = require("../core/seoLocal");
const { runReach, clickDepth } = require("../core/seoReach");
const { serializeEnvelope } = require("palsync/src/mcp/envelope");

const diagnosticInputShape = {
    detail: z.enum(["summary", "normal", "full"]).optional(),
    maxDiagnostics: z.number().int().positive().optional(),
    maxBytes: z.number().int().positive().optional(),
    includePassing: z.boolean().optional(),
    includeDebug: z.boolean().optional()
};

function envelopeOptions(args) {
    return {
        detail: args.detail,
        maxDiagnostics: args.maxDiagnostics,
        maxBytes: args.maxBytes,
        includePassing: args.includePassing,
        includeDebug: args.includeDebug
    };
}

function envelopeFields(workspaceDir, tool, source, args, projection = source, extraFields = null) {
    const options = Object.assign(envelopeOptions(args), { envelopeSource: projection, extraFields });
    const serialized = serializeEnvelope(workspaceDir, tool, source, options);
    return {
        message: serialized.message,
        envelope: serialized.envelope,
        _usage: { rawBytes: serialized.rawBytes }
    };
}

function seoEnvelopeProjection(source) {
    return {
        ok: source.ok,
        filesChecked: source.filesChecked,
        findings: source.findings,
        passing: source.passing,
        debug: source.debug
    };
}

function seoEnvelopeResults(res) {
    const findings = (res.findings || []).slice();
    const passing = (res.passed || []).slice();
    for (const page of res.pages || []) {
        if (page.fetchFailed) {
            findings.push({
                severity: "error",
                rule: "pageFetch",
                file: page.page,
                message: "Page did not render (HTTP " + page.status + "). Check the route in the workflow and the pal.json entry."
            });
            continue;
        }
        for (const finding of page.findings || []) findings.push(Object.assign({}, finding, { file: page.page }));
        for (const item of page.passed || []) passing.push(Object.assign({}, item, { file: page.page }));
        findings.push(...lighthouseEnvelopeFindings(page.lighthouse, page.page));
    }
    if (!res.pages) findings.push(...lighthouseEnvelopeFindings(res.lighthouse, null));
    for (const crawler of Object.values(res.crawlerFiles || {})) {
        for (const finding of crawler.findings || []) findings.push(Object.assign({}, finding, { file: crawler.label }));
    }
    return { findings, passing };
}

// Lighthouse is advisory: failed audits become bounded WARN findings (never errors), so the
// envelope `ok` and the CLI exit code depend only on SEO errors.
const LIGHTHOUSE_ENVELOPE_MAX = 8;
function lighthouseEnvelopeFindings(lh, file) {
    if (!lh || lh.skipped) return [];
    return (lh.failed || []).slice(0, LIGHTHOUSE_ENVELOPE_MAX).map(a => {
        const at = (a.items || []).map(i => i.selector || i.url || i.snippet).filter(Boolean);
        const savings = a.savings ? " Savings: " + Object.entries(a.savings).map(([k, v]) => k + " " + v).join(", ") + "." : "";
        return { severity: "warn", rule: "lighthouse:" + a.id, file,
            message: a.title + (a.displayValue ? " (" + a.displayValue + ")" : "") + "." + savings + (at.length ? " At: " + at.join(", ") + "." : "") };
    });
}

// Compact per-page Lighthouse scores for the envelope (scores 0-100, or the skip reason).
function lighthouseEnvelopeField(res) {
    const summary = res.lighthouseSummary;
    if (!summary) return null;
    if (summary.disabled) return { skipped: true, reason: summary.reason };
    const pages = {};
    const entries = res.pages ? res.pages.filter(p => p.lighthouse).map(p => [p.page, p.lighthouse]) : (res.lighthouse ? [["landing", res.lighthouse]] : []);
    for (const [page, lh] of entries) {
        if (lh && lh.skipped) pages[page] = { skipped: true, reason: lh.reason };
        else if (lh) pages[page] = Object.assign({}, lh.scores, { failed: (lh.failed || []).length, report: lh.report ? lh.report.html || lh.report.json : null });
    }
    return Object.keys(pages).length ? { advisory: true, lowest: summary.lowest, pages } : { skipped: true, reason: summary.reason || "no pages" };
}

// Server validation notes come back from a failed preview. Print the FULL text of every note
// (group/object: message), not just a count — a count hides content-affecting warnings.
// Copied from palsync's src/mcp/tools.js: the audit tool needs it and pal-growth does not ship
// the rest of that module.
function serverNoteLine(note) {
    if (!note || typeof note !== "object") return null;
    const line = Number(note.lineNumber !== undefined ? note.lineNumber : note.line);
    return Number.isInteger(line) && line > 0 ? line : null;
}

function isBenignServerNote(v) {
    const group = String((v && v.group) || "");
    const object = String((v && v.object) || "");
    const msg = String((v && v.message) || "");
    if (group === "workflow" && object === "Validation" && /^vCPU:\s*\d+,\s*batchSize:\s*\d+$/i.test(msg)) return true;
    if (group === "console" && object === "" && /^Console Desktop (Image|Label) required\.?$/i.test(msg)) return true;
    return false;
}

function formatValidation(notes) {
    if (!notes || !notes.length) return "No validation notes.";
    const benign = [], blocking = [];
    for (const v of notes) (isBenignServerNote(v) ? benign : blocking).push(v);
    const fmt = (title, xs) => {
        const grouped = new Map();
        for (const value of xs) {
            const line = serverNoteLine(value);
            const text = (value.group || "?") + "/" + (value.object || "(general)") + ": " + value.message +
                (line != null ? " (line " + line + ")" : "");
            grouped.set(text, (grouped.get(text) || 0) + 1);
        }
        return title + " (" + xs.length + "):\n" + Array.from(grouped, ([text, count]) =>
            "   - " + text + (count > 1 ? " (×" + count + ")" : "")).join("\n") +
            (xs.length > grouped.size ? "\n" + (xs.length - grouped.size) + " duplicate note(s) grouped." : "");
    };
    const parts = [];
    if (blocking.length) parts.push(fmt("Server validation notes", blocking));
    else parts.push("No blocking server validation notes.");
    if (benign.length) parts.push(fmt("Server informational notes (non-blocking)", benign));
    return parts.join("\n");
}

// Automated-testing gate, copied from palsync's pal_seo_audit. palsync's pal_testing only flips
// ctx.testingEnabled in ITS OWN process — the flag is in-memory (palsync persists it nowhere), so
// it cannot reach this server. pal-growth has no pal_testing tool, so its ctx always starts with
// testingEnabled:true and this gate never fires; tests can still inject false. Keep the check at
// the MCP boundary, before the audit can take the lock or launch a browser.
function testingDisabledResult(ctx, toolName) {
    if (!ctx || ctx.testingEnabled !== false) return null;
    return {
        ran: false,
        skipped: true,
        testingEnabled: false,
        message: "Automated testing is OFF for this session — " + toolName + " was not run. " +
            "Call pal_testing with enabled:true to resume automated testing."
    };
}

const SEO_TOOLS = [
    {
        name: "pal_seo_audit",
        title: "Audit web page SEO",
        description: "Audit last-pushed WEB pages: SEO, crawler files, advisory Lighthouse (lighthouse:false skips). Lists each problem, fix, passing check. Use palbuilder-seo first. No console pals.",
        annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true },
        // The audit's runTest re-requests the shared Webstart lock; a cached grant may be stale
        // after palsync's server released the server-side lock (see src/mcp/server.js).
        freshLock: true,
        inputShape: Object.assign({}, diagnosticInputShape, { lighthouse: z.boolean().optional() }),
        async run(ctx, args = {}) {
            const disabled = testingDisabledResult(ctx, "pal_seo_audit");
            if (disabled) return disabled;
            const res = await runSeoAudit(ctx.session, ctx.record.palGuid, ctx.record, ctx.workspaceDir,
                { lighthouse: args.lighthouse !== false });
            if (ctx.lifecycle) ctx.lifecycle.onActivity(); // audit takes the lock via preview — re-arm idle
            if (!res.audited) {
                return Object.assign(res, { message: "SEO audit could not run: " + res.reason +
                    (res.validation && res.validation.length ? "\n" + formatValidation(res.validation) : "") });
            }
            const dirtyNote = res.dirty
                ? "\n⚠ You have un-pushed local changes (" + (res.dirtyFiles || []).join(", ") + "). This audit reflects the LAST PUSHED version — pal_push, then audit again to check your latest edits."
                : "";
            const envelopeResults = seoEnvelopeResults(res);
            const source = Object.assign({}, res, {
                ok: (res.errors || 0) === 0,
                filesChecked: null,
                findings: envelopeResults.findings,
                passing: envelopeResults.passing,
                debug: dirtyNote || null
            });
            const projection = seoEnvelopeProjection(source);
            return Object.assign({
                audited: !!res.audited,
                errors: res.errors || 0,
                warnings: res.warnings || 0,
                dirty: !!res.dirty,
                dirtyFiles: res.dirtyFiles || []
            }, envelopeFields(ctx.workspaceDir, "pal_seo_audit", source, args, projection,
                res.lighthouseSummary ? { lighthouse: lighthouseEnvelopeField(res) } : null));
        }
    },
    {
        name: "pal_seo_check",
        title: "Check local SEO source",
        description: "Offline SEO checks on LOCAL source files (no push): lint (head tags, headings, alt, canonicals, internal links), schema (JSON-LD fields), drift (mode snapshot|diff against a baseline; the baseline must stay under the workspace's .palsync/ directory), agentic (robots.txt AI crawlers, llms.txt, 404). For the rendered page use pal_seo_audit.",
        // drift mode snapshot writes the baseline file; every other check only reads.
        annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true },
        needsCtx: false,
        inputShape: {
            check: z.enum(["lint", "schema", "drift", "agentic"]),
            mode: z.enum(["snapshot", "diff"]).optional(),
            domain: z.string().optional(),
            baseline: z.string().optional(),
            maxFindings: z.number().int().positive().optional()
        },
        async run(ctx, args = {}) {
            // restrictBaseline: an agent's baseline argument must not write outside the workspace.
            const res = runLocalSeo(args.check, ctx.workspaceDir,
                { mode: args.mode, domain: args.domain, baseline: args.baseline, restrictBaseline: true });
            const cap = args.maxFindings || 100;
            const findings = res.findings || [];
            const out = Object.assign({}, res, { ok: (res.errors || 0) === 0, findings: findings.slice(0, cap) });
            if (findings.length > cap) out.findingsOmitted = findings.length - cap;
            delete out.blockList;
            return Object.assign(out, { message: JSON.stringify(out) });
        }
    },
    {
        name: "pal_seo_reach",
        title: "Check bot access, redirects, and certificate",
        description: "Read-only network check of one origin: per-bot robots.txt verdict and HTTP status (Googlebot, Bingbot, OAI-SearchBot, ChatGPT-User, GPTBot, PerplexityBot, ClaudeBot; Google-Extended as a robots.txt token only), http/https and www/bare redirect variants (pass = one 301/308 hop to one final URL), and certificate days left (warn < 30, error < 7). Requests go only to the origin host and its www/bare pair, at most 1 per second and 60 per run, with no cookies. A user-agent test does not prove a firewall rule.",
        annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true },
        needsCtx: false,
        inputShape: {
            origin: z.string(),
            paths: z.array(z.string().regex(/^\//)).max(5).optional(),
            maxFindings: z.number().int().positive().optional()
        },
        async run(ctx, args = {}) {
            const res = await runReach(args.origin, { paths: args.paths });
            return capped(res, args.maxFindings);
        }
    },
    {
        name: "pal_seo_depth",
        title: "Check click depth and orphan pages",
        description: "Offline click-depth check on LOCAL pages: builds the link graph from static <a href> links in pages/ and their static fragments, reports depth from the home page, pages deeper than 3 clicks, and orphans (no inlink). Links that workflows build from data are not seen.",
        annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true },
        needsCtx: false,
        inputShape: {
            domain: z.string().optional(),
            maxFindings: z.number().int().positive().optional()
        },
        async run(ctx, args = {}) {
            return capped(clickDepth(ctx.workspaceDir, { domain: args.domain }), args.maxFindings);
        }
    }
];

function capped(res, maxFindings) {
    const cap = maxFindings || 100;
    const findings = res.findings || [];
    const out = Object.assign({}, res, { ok: (res.errors || 0) === 0, findings: findings.slice(0, cap) });
    if (findings.length > cap) out.findingsOmitted = findings.length - cap;
    return Object.assign(out, { message: JSON.stringify(out) });
}

module.exports = {
    SEO_TOOLS,
    seoEnvelopeProjection,
    seoEnvelopeResults,
    lighthouseEnvelopeField,
    formatValidation,
    testingDisabledResult
};
