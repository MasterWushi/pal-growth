"use strict";
// The pal-growth MCP server runs beside palsync's own MCP server for the same user and pal.
// The server-side Webstart lock is re-granted to the same user, but each process caches its own
// session.lockInfo. If pal-growth released the lock (idle timer, exit signal, or client
// disconnect), palsync's process would keep its cached grant and skip LockPal.do on its next
// acquire, believing it still holds a lock that is gone. These tests pin the contract:
// pal-growth acquires no lock up front and never releases the shared one.
const { test } = require("node:test");
const assert = require("node:assert");
const { Client } = require("@modelcontextprotocol/sdk/client/index.js");
const { InMemoryTransport } = require("@modelcontextprotocol/sdk/inMemory.js");
const { tmpWorkspace } = require("./helpers");

// seoTools destructures runSeoAudit when it loads, so patch the core BEFORE requiring the server.
// No network: the audit path runs through the real tool and server; the stub only reports a run.
const seoAudit = require("../src/core/seoAudit");
let auditRuns = 0;
seoAudit.runSeoAudit = async (session) => {
    auditRuns++;
    assert.equal(session.lockInfo && session.lockInfo.lockGranted, true, "test must start with a held lock");
    return { audited: true, errors: 0, warnings: 0, findings: [], passed: [], pages: [], dirty: false, dirtyFiles: [] };
};
const { createContextGetter, createSharedLockLifecycle } = require("../src/mcp/server");
const { createTestServer } = require("./helpers");

test("context getter: acquires no lock and installs a lifecycle that cannot release", async () => {
    const ws = tmpWorkspace();
    const held = { lockGranted: true };
    const built = {
        session: { lockInfo: held },
        record: { palGuid: "guid-1" },
        workspaceDir: ws,
        lifecycle: { release: async () => { throw new Error("buildContext's real lifecycle must be replaced"); } }
    };
    const builds = [];
    const getCtx = createContextGetter(ws, {
        log: () => {},
        build: async (dir, opts) => { builds.push({ dir, opts }); return built; }
    });

    const ctx = await getCtx();
    assert.strictEqual(await getCtx(), ctx, "the context promise must be memoized");
    assert.equal(builds.length, 1, "one login per process");
    assert.equal(builds[0].dir, ws);
    assert.equal(builds[0].opts.acquireLock, false, "buildContext must not auto-acquire (no signal-handler release)");
    assert.equal(typeof builds[0].opts.log, "function");

    assert.equal(ctx.lifecycle.held(), false);
    assert.deepEqual(await ctx.lifecycle.acquire(), { acquired: false, blocked: "shared-lock-not-released" });
    ctx.lifecycle.onActivity();
    const released = await ctx.lifecycle.release("idle-timeout");
    assert.equal(released.released, false);
    assert.match(released.reason, /never releases/);
    assert.strictEqual(ctx.session.lockInfo, held, "a held lock must survive every release attempt");
});

test("pal_seo_audit with a held lock runs and never releases it", async () => {
    const ws = tmpWorkspace();
    const session = { lockInfo: { lockGranted: true } };
    const lifecycle = createSharedLockLifecycle();
    let releaseCalls = 0;
    const ctx = {
        session,
        record: { palGuid: "guid-1" },
        workspaceDir: ws,
        lifecycle: Object.assign({}, lifecycle, {
            release: async (...args) => {
                releaseCalls++;
                return lifecycle.release(...args);
            }
        }),
        testingEnabled: true
    };
    auditRuns = 0;
    const server = createTestServer(async () => ctx, ws);
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    const client = new Client({ name: "pal-growth-lock-test", version: "1" });
    await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
    try {
        const out = await client.callTool({ name: "pal_seo_audit", arguments: {} });
        assert.ok(!out.isError, "the audit path must return a normal result");
        assert.equal(auditRuns, 1, "the audit path must actually run");
        assert.equal(releaseCalls, 0, "the audit path must never release the shared lock");
        assert.equal(session.lockInfo.lockGranted, true, "the held lock must still be held afterwards");
    } finally {
        await client.close();
    }
});
