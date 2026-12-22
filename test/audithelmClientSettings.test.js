"use strict";
// The AuditHelm checklist and target keyword methods, MCP tools, and CLI commands, against a mocked
// AuditHelm. The checklist here is the one stored in AuditHelm; test/checklist.test.js covers the
// workspace playbook checklist, which is a different thing.
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const { createClient, audithelmConfig, AuditHelmError } = require("../src/core/audithelm");
const { AUDITHELM_TOOLS } = require("../src/mcp/audithelmTools");
const { run: cliRun } = require("../src/cli/audithelmCommand");
const { SERVER_INSTRUCTIONS } = require("../src/mcp/server");
const { tmpWorkspace } = require("./helpers");

const ENV = { AUDITHELM_CP_USER: "user", AUDITHELM_CP_PASS: "pass", AUDITHELM_API_KEY: "ahk_test" };
const ENV_ONLY = { keychain: { getPassword: () => null }, resolvePassword: () => ({ password: null, source: null }) };

const ITEM = {
    itemId: "G0.1", title: "Write the business profile", section: "Phase A", period: "", status: "open", evidence: "",
    date: "2026-12-21", updatedBy: "", source: "", rev: 3, doneWhen: "The profile is confirmed.", ownerOnly: false,
    periodKind: "none", estimateHours: 0.75
};
const CURRENT_ITEM = { itemId: "G0.1", period: "", status: "done", evidence: "link", date: "2026-12-21", updatedBy: "owner", source: "console", rev: 4 };
const KEYWORD = {
    id: 12, phrase: "gift card software", status: "proposed", source: "agent", searches: null, cpc: null, intent: "",
    score: null, targetPage: "", gscPosition: null, createdAt: "2026-12-21", updatedAt: "2026-12-21"
};

// One row per operation: the MCP tool, its input, the CLI arguments, and the request and reply.
const LIST_ERRORS = ["bad_request", "not_found", "unknown_action"];
const KEYWORD_WRITE_ERRORS = LIST_ERRORS.concat("bad_keyword", "inactive_client");
const OPERATIONS = [
    {
        tool: "audithelm_checklist", input: { offset: 2, limit: 1 }, cli: ["checklist", "7", "--offset", "2", "--limit", "1"],
        action: "listChecklist", sent: { offset: 2, limit: 1 },
        reply: { clientName: "Acme", items: [ITEM], offset: 2, limit: 1, total: 137, truncated: true },
        text: /1 of 137 item\(s\), offset 2 \(truncated: next --offset 3\)[\s\S]*G0\.1 \[open, rev 3\]/, errors: LIST_ERRORS
    },
    {
        tool: "audithelm_checklist", input: { itemId: "M1", period: "2026-12" }, cli: ["checklist", "7", "--item-id", "M1", "--period", "2026-12"],
        action: "getChecklistItem", sent: { itemId: "M1", period: "2026-12" },
        reply: { clientName: "Acme", item: Object.assign({}, ITEM, { itemId: "M1", period: "2026-12" }) },
        text: /M1 \(2026-12\) \[open, rev 3\][\s\S]*Done when: The profile is confirmed\./, errors: LIST_ERRORS
    },
    {
        tool: "audithelm_set_checklist_item", input: { itemId: "G0.1", status: "done", evidence: "link", rev: 3 },
        cli: ["set-checklist-item", "7", "--item-id", "G0.1", "--status", "done", "--evidence", "link", "--rev", "3"],
        action: "setChecklistItem", sent: { itemId: "G0.1", status: "done", evidence: "link", rev: 3 },
        reply: { item: Object.assign({}, ITEM, { status: "done", evidence: "link", rev: 4 }) },
        text: /Updated G0\.1 \[done, rev 4\]/, errors: LIST_ERRORS.concat("owner_only"), conflict: { item: CURRENT_ITEM }, current: /Current: G0\.1 \[done, rev 4\]/
    },
    {
        tool: "audithelm_target_keywords", input: { status: "proposed", offset: 0, limit: 1 },
        cli: ["target-keywords", "7", "--status", "proposed", "--offset", "0", "--limit", "1"],
        action: "listTargetKeywords", sent: { status: "proposed", offset: 0, limit: 1 },
        reply: { clientName: "Acme", topics: ["gift cards"], keywords: [KEYWORD], offset: 0, limit: 1, total: 4, truncated: true },
        text: /1 of 4 keyword\(s\), offset 0 \(truncated: next --offset 1\)\n  Topics: gift cards\n  #12 gift card software \[proposed\] searches no data/,
        errors: LIST_ERRORS
    },
    {
        tool: "audithelm_add_target_keyword", input: { phrase: "gift cards, bulk" }, cli: ["add-target-keyword", "7", "--phrase", "gift cards, bulk"],
        action: "addTargetKeyword", sent: { phrase: "gift cards, bulk" }, reply: { result: "added", keyword: KEYWORD },
        text: /^Added: #12/, errors: KEYWORD_WRITE_ERRORS
    },
    {
        tool: "audithelm_set_target_keyword_status", input: { id: 12, from: "proposed", to: "approved" },
        cli: ["set-target-keyword-status", "7", "--id", "12", "--from", "proposed", "--to", "approved"],
        action: "setTargetKeywordStatus", sent: { id: 12, from: "proposed", to: "approved" },
        reply: { keyword: Object.assign({}, KEYWORD, { status: "approved" }) },
        text: /Updated #12 gift card software \[approved\]/, errors: KEYWORD_WRITE_ERRORS,
        conflict: { keyword: Object.assign({}, KEYWORD, { status: "rejected" }) }, current: /Current: #12 gift card software \[rejected\]/
    },
    {
        tool: "audithelm_set_keyword_topics", input: { topics: ["gift cards", "loyalty, rewards"] },
        cli: ["set-keyword-topics", "7", "--topics", "[\"gift cards\",\"loyalty, rewards\"]"],
        action: "setKeywordTopics", sent: { topics: ["gift cards", "loyalty, rewards"] }, reply: { topics: ["gift cards", "loyalty, rewards"] },
        text: /^Topics: gift cards; loyalty, rewards/, errors: KEYWORD_WRITE_ERRORS
    }
];

const ERROR_TEXT = {
    bad_request: /refused the input/,
    not_found: /no such client/,
    owner_only: /Only the owner can set this checklist item to done/,
    bad_keyword: /refused the phrase or a topic/,
    inactive_client: /client is not active/,
    conflict: /changed after you read it[\s\S]*Nothing was written/
};

function mock(reply) {
    const calls = [];
    const fetchImpl = async (url, init) => {
        calls.push(JSON.parse(init.body));
        return { status: 200, text: async () => JSON.stringify(reply) };
    };
    return { calls, fetchImpl, client: createClient({ config: audithelmConfig(ENV), fetchImpl }) };
}

const toolNamed = name => AUDITHELM_TOOLS.find(t => t.name === name);

async function cli(argv, fetchImpl) {
    const ws = tmpWorkspace({});
    const out = { stdout: "", stderr: "" };
    const write = { stdout: process.stdout.write, stderr: process.stderr.write };
    for (const k of ["stdout", "stderr"]) process[k].write = chunk => { out[k] += chunk; return true; };
    try { out.code = await cliRun(argv.concat("--dir", ws), { env: ENV, fetchImpl, ...ENV_ONLY }); } finally {
        for (const k of ["stdout", "stderr"]) process[k].write = write[k];
        fs.rmSync(ws, { recursive: true, force: true });
    }
    return out;
}

for (const op of OPERATIONS) {
    const expectedBody = Object.assign({ clientId: "7", action: op.action, apiKey: "ahk_test" }, op.sent);

    test(op.tool + " (" + op.action + "): the tool and the CLI send the contract request and return the reply", async () => {
        const reply = Object.assign({ ok: true, clientId: 7 }, op.reply);
        const mcp = mock(reply);
        const out = await toolNamed(op.tool).run({ audithelmClient: mcp.client }, Object.assign({ clientId: 7 }, op.input));
        assert.deepEqual(mcp.calls, [expectedBody]);
        assert.equal(out.toolError, undefined);
        assert.deepEqual(JSON.parse(out.message), reply);

        const human = mock(reply);
        const printed = await cli(op.cli, human.fetchImpl);
        assert.equal(printed.code, 0, printed.stderr);
        assert.deepEqual(human.calls, [expectedBody]);
        assert.match(printed.stdout, op.text);

        const json = await cli(op.cli.concat("--json"), mock(reply).fetchImpl);
        assert.deepEqual(JSON.parse(json.stdout), reply);
    });

    test(op.tool + " (" + op.action + "): every error keeps its code, a clear text, and the server message, with one request", async () => {
        for (const code of op.errors.concat(op.conflict ? "conflict" : [])) {
            const reply = Object.assign({ ok: false, error: code, message: "server says why" }, code === "conflict" ? op.conflict : {});
            const expected = code === "unknown_action"
                ? (/keyword/i.test(op.action) ? /published AuditHelm version does not support[\s\S]*owner must publish/ : /published AuditHelm version may not have/)
                : ERROR_TEXT[code];
            const mcp = mock(reply);
            const out = await toolNamed(op.tool).run({ audithelmClient: mcp.client }, Object.assign({ clientId: 7 }, op.input));
            assert.equal(out.toolError, true, code);
            assert.equal(out.error, code);
            const seen = JSON.parse(out.message);
            assert.match(seen.message, expected);
            assert.match(seen.message, /server says why/);
            assert.equal(mcp.calls.length, 1, code + " is never retried");

            const human = mock(reply);
            const printed = await cli(op.cli, human.fetchImpl);
            assert.equal(printed.code, 1);
            assert.match(printed.stderr, expected);
            assert.match(printed.stderr, /server says why/);
            assert.equal(human.calls.length, 1);

            const json = JSON.parse((await cli(op.cli.concat("--json"), mock(reply).fetchImpl)).stdout);
            assert.equal(json.error, code);
            if (code === "conflict") {
                const [key] = Object.keys(op.conflict);
                assert.deepEqual(seen[key], op.conflict[key], "the tool returns the current record");
                assert.deepEqual(json[key], op.conflict[key], "the CLI JSON returns the current record");
                assert.match(printed.stderr, op.current);
            }
        }
    });
}

test("setChecklistItem: certain rules are refused locally, and rev is never read silently", async () => {
    const base = { itemId: "G0.1", status: "done", evidence: "link", rev: 3 };
    const cases = [
        [{ status: "Done" }, /status must be one of: open, done, N\/A/],
        [{ evidence: " " }, /evidence is required/],
        [{ status: "N/A", evidence: undefined }, /reason/],
        [{ rev: undefined }, /rev must be an integer/],
        [{ rev: 0 }, /rev must be an integer/],
        [{ rev: 1.5 }, /rev must be an integer/],
        [{ itemId: "" }, /itemId is required/],
        [{ notes: "x".repeat(5001) }, /at most 5000/]
    ];
    const { client, calls } = mock({ ok: true });
    for (const [change, text] of cases) {
        await assert.rejects(client.setChecklistItem(7, Object.assign({}, base, change)), err => {
            assert.ok(err instanceof AuditHelmError);
            assert.equal(err.code, "invalid_input");
            assert.match(err.message, text);
            return true;
        });
    }
    assert.equal(calls.length, 0);

    await client.setChecklistItem(7, { itemId: "G0.1", status: "open", rev: 3 });
    assert.deepEqual(calls[0], { clientId: "7", itemId: "G0.1", status: "open", rev: 3, action: "setChecklistItem", apiKey: "ahk_test" });
});

test("setChecklistItem: notes are sent, an empty text clears them, and an older AuditHelm is reported", async () => {
    const input = { itemId: "G0.1", status: "open", rev: 3 };
    const current = mock({ ok: true, item: Object.assign({}, ITEM, { notes: "" }) });
    await current.client.setChecklistItem(7, Object.assign({ notes: "Type: B2B\nMarket: Utah" }, input));
    await current.client.setChecklistItem(7, Object.assign({ notes: "" }, input));
    assert.deepEqual(current.calls.map(x => x.notes), ["Type: B2B\nMarket: Utah", ""]);

    const older = mock({ ok: true, item: ITEM });
    await assert.rejects(older.client.setChecklistItem(7, Object.assign({ notes: "x" }, input)), err => err.code === "notes_not_saved");
    await older.client.setChecklistItem(7, input);

    const r = await cli(["set-checklist-item", "7", "--item-id", "G0.1", "--status", "open", "--notes", "Type: B2B", "--rev", "3"], current.fetchImpl);
    assert.equal(r.code, 0, r.stderr);
    assert.equal(current.calls[2].notes, "Type: B2B");
});

test("keyword methods: local checks refuse bad statuses and topics; other rules stay with the server", async () => {
    const { client, calls } = mock({ ok: true });
    const refused = [
        client.targetKeywords(7, { status: "Approved" }),
        client.addTargetKeyword(7, {}),
        client.setTargetKeywordStatus(7, { id: 12, from: "new", to: "approved" }),
        client.setTargetKeywordStatus(7, { id: 12, from: "proposed" }),
        client.setTargetKeywordStatus(7, { id: "x", from: "proposed", to: "approved" }),
        client.setKeywordTopics(7, {}),
        client.setKeywordTopics(7, { topics: "a,b" }),
        client.setKeywordTopics(7, { topics: ["1", "2", "3", "4", "5", "6"] }),
        client.checklist(7, { period: "2026-12" })
    ];
    for (const promise of refused) await assert.rejects(promise, { name: "AuditHelmError", code: "invalid_input" });
    assert.equal(calls.length, 0);

    // An empty list clears the topics, and a status change the server may refuse is still sent.
    await client.setKeywordTopics(7, { topics: [] });
    assert.deepEqual(calls[0].topics, []);
    await client.setTargetKeywordStatus(7, { id: 12, from: "approved", to: "proposed" });
    assert.equal(calls.length, 2);
});

test("add-target-keyword: an existing phrase is a success", async () => {
    const { fetchImpl } = mock({ ok: true, clientId: 7, result: "exists", keyword: KEYWORD });
    const r = await cli(["add-target-keyword", "7", "--phrase", "gift card software"], fetchImpl);
    assert.equal(r.code, 0);
    assert.match(r.stdout, /^Already exists: #12 gift card software \[proposed\]/);
});

test("CLI writes: a swallowed flag, an unquoted value, or bad topics make no request", async () => {
    const { fetchImpl, calls } = mock({ ok: true });
    for (const argv of [
        ["add-target-keyword", "--phrase", "--json"],
        ["add-target-keyword", "7", "--phrase", "gift", "cards"],
        ["set-checklist-item", "7", "--item-id", "G0.1", "--status", "done", "--evidence", "--rev", "3"],
        ["set-checklist-item", "7", "--item-id", "G0.1", "--status", "done", "--evidence", "link"],
        ["set-keyword-topics", "7"],
        ["set-keyword-topics", "7", "--topics", "gift cards"]
    ]) {
        const r = await cli(argv, fetchImpl);
        assert.equal(r.code, 2, argv.join(" "));
        assert.ok(r.stderr.length > 0);
    }
    assert.equal(calls.length, 0);
});

test("the keyword write tools need an owner request, the checklist tool has standing permission, and their schemas hold the certain rules", () => {
    const { z } = require("zod");
    const writes = ["audithelm_set_checklist_item", "audithelm_add_target_keyword", "audithelm_set_target_keyword_status", "audithelm_set_keyword_topics"];
    for (const name of writes) {
        const tool = toolNamed(name);
        if (name === "audithelm_set_checklist_item") {
            assert.match(tool.description, /Standing owner permission: update items during Playbook work/);
            assert.match(tool.description, /never set an ownerOnly item to done/);
            assert.doesNotMatch(tool.description, /only when the owner asks/);
        } else assert.match(tool.description, /only when the owner asks for this change in the current conversation/);
        assert.equal(tool.annotations.readOnlyHint, false);
        assert.ok(SERVER_INSTRUCTIONS.includes(name), "server instructions name " + name);
    }
    for (const name of ["audithelm_checklist", "audithelm_target_keywords"]) assert.equal(toolNamed(name).annotations.readOnlyHint, true);

    const item = z.object(toolNamed("audithelm_set_checklist_item").inputShape);
    assert.equal(item.safeParse({ itemId: "G0.1", status: "open", rev: 1 }).success, true);
    assert.equal(item.safeParse({ itemId: "G0.1", status: "open" }).success, false, "rev is required");
    const topics = z.object(toolNamed("audithelm_set_keyword_topics").inputShape);
    assert.equal(topics.safeParse({ topics: [] }).success, true);
    assert.equal(topics.safeParse({ topics: ["1", "2", "3", "4", "5", "6"] }).success, false);
});
