"use strict";
// The pal-growth MCP server: serves the SEO tools (pal_seo_audit, pal_seo_check) and, when
// AuditHelm is configured, the audithelm_* bridge tools over stdio.
//
// The SEO audit reuses palsync's pal workspace context (login + pal record + lock) through
// palsync's own src/mcp/context.js, so it behaves exactly as it did inside palsync. Those
// modules are palsync's public-to-us surface, not copies: pal-growth keeps one-way dependency
// on the pinned palsync git ref. The context is built WITHOUT acquiring the lock and with a
// lifecycle that never releases it (see createSharedLockLifecycle): palsync's server may hold
// the same per-user lock, so only the audit's own runTest takes it, and nobody here drops it.
// All other tools are offline and never build that context.
//
// LIFETIME CONTRACT: this process lives exactly as long as its client keeps the stdio pipe
// open. Only a closed pipe, a signal, or an uncaughtException ends it.
const { McpServer } = require("@modelcontextprotocol/sdk/server/mcp.js");
const { StdioServerTransport } = require("@modelcontextprotocol/sdk/server/stdio.js");
const { ListToolsRequestSchema } = require("@modelcontextprotocol/sdk/types.js");
const { SEO_TOOLS } = require("./seoTools");
const { GROWTH_TOOLS } = require("./growthTools");
const { audithelmTools } = require("./audithelmTools");
const { buildContext } = require("palsync/src/mcp/context");
const { stableStringify } = require("palsync/src/core/stableStringify");
const { serializeToolDefinitions } = require("palsync/src/mcp/toolSchema");
const pkg = require("../../package.json");

const SERVER_INSTRUCTIONS = "pal-growth runtime tools act on the LAST PUSHED server version. Push local changes with pal_push before SEO audits. pal_seo_check, pal_seo_depth, growth_* proposal checks, and growth_profile_stamp are offline or read-only workspace checks. pal_seo_reach is a read-only network check of one origin. audithelm_* tools mostly read AuditHelm data for the linked client, except audithelm_update_finding writes a finding (requires an APPROVED proposalId), audithelm_recheck queues a paid check, and audithelm_backlinks, audithelm_keyword_metrics, and audithelm_keyword_ideas can bill. audithelm_set_checklist_item writes the AuditHelm Playbook checklist for free: read audithelm_checklist at the start of growth or SEO work, and update each item as its step finishes (standing owner permission). audithelm_add_target_keyword, audithelm_set_target_keyword_status, and audithelm_set_keyword_topics write AuditHelm settings for free: use them only when the owner asks for that change in the current conversation. None of these four needs a proposal; never retry a conflict automatically.";

function byToolName(a, b) {
    // Code-point order, NOT localeCompare — locale/ICU dependent.
    return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
}

// All diagnostics go to stderr: the agent talks over stdio, so stdout must stay pure protocol.
function logErr(msg) { try { process.stderr.write("[pal-growth-mcp] " + msg + "\n"); } catch (e) { /* stderr gone */ } }
function stackOf(err) { return err && err.stack ? err.stack : String(err); }

// audithelmOptions go to audithelmConfig (keychain/resolvePassword injection in tests).
function createServer(getCtx, workspaceDir, { env = process.env, audithelmOptions = {} } = {}) {
    const server = new McpServer(
        { name: "pal-growth", version: pkg.version },
        { instructions: SERVER_INSTRUCTIONS }
    );

    // AuditHelm tools join only when AuditHelm is configured, so other sessions pay no tool
    // bytes. When they are absent at startup, every tool call re-checks the config; the first
    // time it is present they are registered once on the live server (the SDK announces the
    // tools/list_changed notification).
    const audithelmOpts = Object.assign({ workspaceDir }, audithelmOptions);
    const startupAudithelm = audithelmTools(env, audithelmOpts);
    let audithelmRegistered = startupAudithelm.length > 0;
    const pending = SEO_TOOLS.concat(GROWTH_TOOLS, startupAudithelm).map(t => ({ name: t.name, tool: t }));
    pending.sort(byToolName);
    let definitions = [];

    function refreshAudithelm() {
        if (audithelmRegistered) return;
        let added;
        try { added = audithelmTools(env, audithelmOpts); } catch (err) { return; }
        if (!added.length) return;
        const listed = new Set(pending.map(entry => entry.name));
        const fresh = added.filter(t => !listed.has(t.name));
        try {
            for (const t of fresh) {
                registerOne(t);
                pending.push({ name: t.name, tool: t });
            }
        } finally {
            pending.sort(byToolName);
            definitions = serializeToolDefinitions(pending.map(entry => entry.tool));
        }
        // Only after every tool registered: a failure part way leaves the flag false, so the
        // next tool call's re-check adds the remaining tools.
        audithelmRegistered = true;
        logErr("AuditHelm is now configured — registered " + fresh.length + " audithelm_* tools");
    }

    const withAudithelmRecheck = handler => async (args, extra) => {
        try {
            return await handler(args, extra);
        } finally {
            try { refreshAudithelm(); } catch (err) { logErr("AuditHelm tool registration failed: " + stackOf(err)); }
        }
    };

    function registerOne(t) {
        server.registerTool(
            t.name,
            { description: t.description, inputSchema: t.inputShape, annotations: t.annotations, title: t.title },
            withAudithelmRecheck(async (args) => {
                // Belt-and-suspenders: the SDK already wraps handlers, but we catch here too so
                // every failure is logged with its tool name + stack and the agent still gets a
                // clean error result.
                try {
                    // needsCtx:false — a fully-offline, read-only tool skips the login+lock
                    // lifecycle and runs against a bare { workspaceDir }. DEFAULT IS CTX-REQUIRED.
                    const ctx = t.needsCtx === false ? { workspaceDir } : await getCtx();
                    // freshLock: the memoized context keeps the grant it cached at login, but
                    // palsync's MCP server may have released the server-side shared lock since.
                    // runTest skips LockPal.do when session.lockInfo.lockGranted is true, so drop
                    // the cached grant and let the audit request a fresh one (the server re-grants
                    // to the same user).
                    if (t.freshLock && ctx && ctx.session) ctx.session.lockInfo = undefined;
                    const res = await t.run(ctx, args || {});
                    if (ctx && ctx.lifecycle) ctx.lifecycle.onActivity();
                    // A tool may return its own MCP content blocks. Otherwise fall back to text.
                    const content = (res && Array.isArray(res.content))
                        ? res.content
                        : [{ type: "text", text: res.message || stableStringify(res, 2) }];
                    // ONE central isError rule: only toolError/isError marks an MCP error. A
                    // behavioral outcome (audit findings, a failed render) is a normal result.
                    const toolError = !!(res && (res.toolError === true || res.isError === true));
                    if (res && Array.isArray(res.content)) return { content, isError: toolError ? true : res.isError };
                    return toolError ? { content, isError: true } : { content };
                } catch (err) {
                    logErr("tool '" + t.name + "' failed: " + stackOf(err));
                    return {
                        isError: true,
                        content: [{ type: "text", text: "pal-growth tool '" + t.name + "' failed: " + (err && err.message ? err.message : String(err)) }]
                    };
                }
            })
        );
    }

    for (const entry of pending) registerOne(entry.tool);

    // Answer tools/list from palsync's compact schema serializer instead of the SDK's own
    // conversion, so hosts do not pay per-tool boilerplate bytes.
    definitions = serializeToolDefinitions(pending.map(entry => entry.tool));
    server.server.removeRequestHandler("tools/list");
    server.server.setRequestHandler(ListToolsRequestSchema, () => ({ tools: definitions }));
    return server;
}

// pal-growth shares the pal's server-side Webstart lock with palsync's own MCP server for the same
// user. The server re-grants the lock to the same user, but each process caches its own
// session.lockInfo: if pal-growth released the lock (idle timer, exit signal, or client
// disconnect), palsync's process would keep its cached grant, skip LockPal.do on its next
// acquire, and believe it still holds a lock that is gone. So pal-growth NEVER releases: it has no
// idle timer and no signal handlers, and the audit's own runTest acquires the lock when it needs
// one and leaves it held. pal-growth also cannot tell a freshly acquired lock from a same-user
// re-grant (GetPal's teamInfo does not expose Webstart locks), so releasing is never provably safe.
function createSharedLockLifecycle() {
    return {
        held: () => false,
        acquire: async () => ({ acquired: false, blocked: "shared-lock-not-released" }),
        onActivity() {},
        release: async (reason) => ({
            released: false,
            reason: "pal-growth never releases the shared pal lock (" + (reason || "explicit") + ")"
        })
    };
}

// Lazily build the pal context, only for tools that need it (pal_seo_audit), and memoize the
// PROMISE so concurrent first calls share one login. acquireLock:false — buildContext must not
// auto-acquire (that installs release-on-signal handlers); the audit's runTest takes the lock when
// it needs one. The real LockLifecycle is replaced with the non-releasing stub above. A failed
// build resets so the next call can retry cleanly. `build` is injectable for tests.
function createContextGetter(workspaceDir, { build = buildContext, log = logErr } = {}) {
    let ctxPromise = null;
    return () => {
        if (!ctxPromise) {
            ctxPromise = build(workspaceDir, { log, acquireLock: false })
                .then(ctx => {
                    ctx.lifecycle = createSharedLockLifecycle();
                    return ctx;
                })
                .catch(err => { ctxPromise = null; throw err; });
        }
        return ctxPromise;
    };
}

// Process-level safety net, asymmetric on purpose:
//   - unhandledRejection: usually a stray background reject — LOG LOUDLY and KEEP SERVING.
//   - uncaughtException: process state may be corrupt — a logged clean exit(1) beats limping on.
function installProcessGuards() {
    process.on("unhandledRejection", (reason) => {
        logErr("UNHANDLED REJECTION (kept alive — server still serving): " + stackOf(reason));
    });
    process.on("uncaughtException", (err) => {
        logErr("UNCAUGHT EXCEPTION (exiting cleanly — process state may be unsafe): " + stackOf(err));
        process.exit(1);
    });
}

async function main() {
    installProcessGuards();
    const workspaceDir = process.env.PAL_GROWTH_WORKSPACE || process.env.PALSYNC_WORKSPACE || process.cwd();

    const server = createServer(createContextGetter(workspaceDir), workspaceDir);
    const transport = new StdioServerTransport();
    // EPIPE et al.: a stream 'error' with no listener becomes an uncaughtException. Degrade.
    transport.onerror = (err) => logErr("stdio transport error: " + stackOf(err));
    process.stdout.on("error", (err) => logErr("stdout stream error (" + (err && err.code ? err.code : "?") + "): " + stackOf(err)));
    process.stdin.on("error", (err) => logErr("stdin stream error (" + (err && err.code ? err.code : "?") + "): " + stackOf(err)));

    await server.connect(transport);

    // Client closed the pipe → the session is over. Do NOT release the lock: palsync may hold the
    // same per-user lock and would keep its cached grant (see createSharedLockLifecycle). The
    // server re-grants the lock to the same user on the next acquire.
    let shuttingDown = false;
    const shutdown = async (why) => {
        if (shuttingDown) return;
        shuttingDown = true;
        logErr(why + " — shutting down (shared pal lock intentionally left held)");
        process.exit(0);
    };
    process.stdin.on("end", () => shutdown("client disconnected (stdin ended)"));
    process.stdin.on("close", () => shutdown("client disconnected (stdin closed)"));
    server.server.onclose = () => shutdown("transport closed");

    logErr("serving for workspace " + workspaceDir);
}

module.exports = { createServer, createContextGetter, createSharedLockLifecycle, main, installProcessGuards, SEO_TOOLS, GROWTH_TOOLS, SERVER_INSTRUCTIONS };
