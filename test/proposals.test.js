"use strict";
// Spec 53: src/core/proposals.js — parser, static rules, dependency cycle, canExecute.
// Each static rule gets one passing and one failing fixture; canExecute covers each reason.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { parseProposal, loadProposals, validateProposals, canExecute, readStrategyConfirmedAt, parseAuditHelmFindingIds, maskIgnored, checkUpdateFindingProposal, loadProposalsGuarded, loadProposalsInWorkspace } = require("../src/core/proposals");

// Body masker checks (sections and Decision Log rows): the example text is
// masked, and the line after the prefix is kept only when the fence closes.
function bodyVisible(text) { return maskIgnored(text.split("\n")).join("\n"); }
function masksThenCloses(prefix) {
    const v = bodyVisible(prefix + "AFTER");
    assert.doesNotMatch(v, /REJECTED|APPROVED/, JSON.stringify(prefix) + ": fenced example is masked");
    assert.match(v, /AFTER$/, JSON.stringify(prefix) + ": the fence closes");
}
// Header check: any fence before the first ## heading makes the header
// unreadable, so no Status is read and every gate refuses.
function headerRefused(text, what) {
    const p = parseProposal(text, "proposals/001-x.md");
    assert.equal(p.status, "", JSON.stringify(text) + ": no Status is read");
    assert.match(p.headerProblem || "", what, JSON.stringify(text) + ": the problem is named");
    return p;
}
const { tmpWorkspace } = require("./helpers");

function proposalText({ status = "DRAFT", type = "tech-seo", goal = "clicks", summary = "Fix the title.", dependsOn = "none", supersedes = "none", reverts = "none", published = "", rejectedReason = "", trackerType = "", scopedFiles = "pages/home.html", ownerSteps = "", stale = null } = {}) {
    const lines = [
        "# Proposal",
        "",
        "- **Status:** " + status,
        "- **Rejected Reason:** " + rejectedReason,
        "- **Type:** " + type,
        ...(trackerType ? ["- **Tracker Type:** " + trackerType] : []),
        "- **Goal Metric:** " + goal,
        "- **Scoped Files:** " + scopedFiles,
        ...(ownerSteps ? ["- **Owner steps:** " + ownerSteps] : []),
        ...(stale !== null ? ["- **Stale:** " + stale] : []),
        "- **Published:** " + published,
        "- **Depends on:** " + dependsOn,
        "- **Supersedes:** " + supersedes,
        "- **Reverts:** " + reverts,
        "",
        "## Summary",
        "",
        summary,
        ""
    ];
    return lines.join("\n");
}

function load(files) {
    const dir = Object.keys(files).length ? tmpWorkspace(Object.fromEntries(Object.entries(files).map(([name, opts]) =>
        ["proposals/" + name, opts && typeof opts === "object" && "text" in opts ? opts.text : proposalText(opts)]))) : tmpWorkspace();
    try { return loadProposals(path.join(dir, "proposals")); }
    finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

function rules(findings) { return findings.map(f => f.rule); }

test("proposals: a clean proposal has no findings", () => {
    const list = load({ "001-clean.md": {} });
    assert.deepEqual(validateProposals(list), []);
    assert.equal(list[0].id, "001");
    assert.equal(list[0].status, "DRAFT");
    assert.equal(list[0].summary, "Fix the title.");
});

test("proposals: duplicate-id — the id is unique in proposals/", () => {
    const dup = load({ "001-a.md": {}, "001-b.md": {} });
    assert.ok(rules(validateProposals(dup)).includes("duplicate-id"));
    const unique = load({ "001-a.md": {}, "002-b.md": {} });
    assert.ok(!rules(validateProposals(unique)).includes("duplicate-id"));
    assert.deepEqual(validateProposals(unique), []);
});

test("proposals: invalid-status", () => {
    const bad = load({ "001-a.md": { status: "DONE" } });
    assert.ok(rules(validateProposals(bad)).includes("invalid-status"));
    const good = load({ "001-a.md": { status: "DRAFT" } });
    assert.deepEqual(validateProposals(good), []);
    const legacy = load({ "001-a.md": { text: proposalText({ status: "Status: DRAFT *(note)*" }) } });
    assert.deepEqual(validateProposals(legacy), []);
});

test("proposals: status-type-mismatch — off-site/tracker-task never SHIPPED_TEST/PUBLISHED; others never OWNER_DONE", () => {
    const offShipped = load({ "001-a.md": { type: "off-site", status: "SHIPPED_TEST", scopedFiles: "N/A", ownerSteps: "1. Ask for a link." } });
    assert.ok(rules(validateProposals(offShipped)).includes("status-type-mismatch"));
    const offDone = load({ "001-a.md": { type: "off-site", status: "OWNER_DONE", published: "2026-01-02", scopedFiles: "N/A", ownerSteps: "1. Ask for a link." } });
    assert.deepEqual(validateProposals(offDone), []);
    const trackerPublished = load({ "001-a.md": { type: "tracker-task", status: "PUBLISHED", published: "2026-01-02", trackerType: "Bug", scopedFiles: "N/A", ownerSteps: "1. File it." } });
    assert.ok(rules(validateProposals(trackerPublished)).includes("status-type-mismatch"));
    const onSiteDone = load({ "001-a.md": { status: "OWNER_DONE", published: "2026-01-02" } });
    assert.ok(rules(validateProposals(onSiteDone)).includes("status-type-mismatch"));
    const onSiteShipped = load({ "001-a.md": { status: "SHIPPED_TEST" } });
    assert.deepEqual(validateProposals(onSiteShipped), []);
});

test("proposals: invalid-type", () => {
    const bad = load({ "001-a.md": { type: "seo-fix" } });
    assert.ok(rules(validateProposals(bad)).includes("invalid-type"));
    const good = load({ "001-a.md": { type: "cro-update" } });
    assert.deepEqual(validateProposals(good), []);
});

test("proposals: invalid-goal-metric", () => {
    const bad = load({ "001-a.md": { goal: "traffic" } });
    assert.ok(rules(validateProposals(bad)).includes("invalid-goal-metric"));
    const good = load({ "001-a.md": { goal: "none" } });
    assert.deepEqual(validateProposals(good), []);
});

test("proposals: empty-summary", () => {
    const bad = load({ "001-a.md": { summary: "" } });
    assert.ok(rules(validateProposals(bad)).includes("empty-summary"));
    const good = load({ "001-a.md": { summary: "One short sentence." } });
    assert.deepEqual(validateProposals(good), []);
});

test("proposals: rejected-reason must start with false positive:, duplicate of NNN:, or out of scope:", () => {
    const bad = load({ "001-a.md": { status: "REJECTED", rejectedReason: "not needed" } });
    assert.ok(rules(validateProposals(bad)).includes("rejected-reason"));
    for (const reason of ["false positive: it is 200", "duplicate of 002: same fix", "out of scope: no traffic"]) {
        const good = load({ "001-a.md": { status: "REJECTED", rejectedReason: reason } });
        assert.deepEqual(validateProposals(good), [], reason);
    }
    const blank = load({ "001-a.md": { status: "DRAFT", rejectedReason: "" } });
    assert.deepEqual(validateProposals(blank), []);
});

test("proposals: tracker-task needs a valid Tracker Type", () => {
    const bad = load({ "001-a.md": { type: "tracker-task", trackerType: "Epic", scopedFiles: "N/A", ownerSteps: "1. File it." } });
    assert.ok(rules(validateProposals(bad)).includes("invalid-tracker-type"));
    const good = load({ "001-a.md": { type: "tracker-task", trackerType: "Bug", scopedFiles: "N/A", ownerSteps: "1. File it." } });
    assert.deepEqual(validateProposals(good), []);
});

test("proposals: off-site and tracker-task need Scoped Files: N/A and Owner steps:", () => {
    const badScoped = load({ "001-a.md": { type: "off-site", scopedFiles: "pages/home.html", ownerSteps: "1. Ask." } });
    assert.ok(rules(validateProposals(badScoped)).includes("scoped-files"));
    const badSteps = load({ "001-a.md": { type: "tracker-task", trackerType: "Task", scopedFiles: "N/A", ownerSteps: "" } });
    assert.ok(rules(validateProposals(badSteps)).includes("owner-steps"));
    const good = load({ "001-a.md": { type: "off-site", scopedFiles: "N/A", ownerSteps: "1. Ask for a link." } });
    assert.deepEqual(validateProposals(good), []);
});

test("proposals: Depends on / Supersedes / Reverts ids must exist", () => {
    const badDep = load({ "001-a.md": { dependsOn: "009" } });
    assert.ok(rules(validateProposals(badDep)).includes("unknown-depends-on"));
    const badSup = load({ "001-a.md": { supersedes: "009" } });
    assert.ok(rules(validateProposals(badSup)).includes("unknown-supersedes"));
    const badRev = load({ "001-a.md": { reverts: "009" } });
    assert.ok(rules(validateProposals(badRev)).includes("unknown-reverts"));
    const good = load({ "001-a.md": { dependsOn: "002" }, "002-b.md": { status: "REJECTED", rejectedReason: "out of scope: old" } });
    assert.deepEqual(validateProposals(good), []);
});

test("proposals: Depends on cycle", () => {
    const cyclic = load({ "001-a.md": { dependsOn: "002" }, "002-b.md": { dependsOn: "001" } });
    assert.ok(rules(validateProposals(cyclic)).includes("dependency-cycle"));
    const acyclic = load({ "001-a.md": { dependsOn: "002" }, "002-b.md": {} });
    assert.deepEqual(validateProposals(acyclic), []);
});

test("proposals: PUBLISHED / OWNER_DONE / MEASURED need a YYYY-MM-DD Published date", () => {
    const bad = load({ "001-a.md": { status: "PUBLISHED", published: "" } });
    assert.ok(rules(validateProposals(bad)).includes("published-date"));
    const badForm = load({ "001-a.md": { status: "PUBLISHED", published: "Jan 2026" } });
    assert.ok(rules(validateProposals(badForm)).includes("published-date"));
    const good = load({ "001-a.md": { status: "PUBLISHED", published: "2026-01-02" } });
    assert.deepEqual(validateProposals(good), []);
    const draft = load({ "001-a.md": { status: "DRAFT", published: "" } });
    assert.deepEqual(validateProposals(draft), []);
});

test("proposals: parser reads header fields and ## Summary exactly as the template writes them", () => {
    const parsed = parseProposal(proposalText({ dependsOn: "001, 002", supersedes: "003", reverts: "004" }), "proposals/010-example.md");
    assert.equal(parsed.id, "010");
    assert.equal(parsed.fields["Goal Metric"], "clicks");
    assert.deepEqual(parsed.dependsOn, ["001", "002"]);
    assert.deepEqual(parsed.supersedes, ["003"]);
    assert.deepEqual(parsed.reverts, ["004"]);
});

function listOf(...texts) {
    return texts.map((text, i) => parseProposal(text, "proposals/" + String(i + 1).padStart(3, "0") + "-x.md"));
}

test("canExecute: ok only for APPROVED on-site, not stale, done dependencies, matching stamps", () => {
    const list = listOf(
        proposalText({ status: "APPROVED", type: "tech-seo", dependsOn: "002" }),
        proposalText({ status: "PUBLISHED", published: "2026-01-02" })
    );
    assert.deepEqual(canExecute(list, "001", "2026-01-01", "2026-01-01"), { ok: true, reasons: [] });
    // Numeric and zero-padded ids resolve the same.
    assert.equal(canExecute(list, "1", "2026-01-01", "2026-01-01").ok, true);
});

test("canExecute: each reason", () => {
    const stamps = ["2026-01-01", "2026-01-01"];
    const cases = [
        ["missing proposal", listOf(proposalText({ status: "APPROVED" })), "099", stamps, /not found/],
        ["not APPROVED", listOf(proposalText({ status: "DRAFT" })), "001", stamps, /not APPROVED/],
        ["off-site type", listOf(proposalText({ status: "APPROVED", type: "off-site", scopedFiles: "N/A", ownerSteps: "1. Ask." })), "001", stamps, /off-site/],
        ["tracker-task type", listOf(proposalText({ status: "APPROVED", type: "tracker-task", trackerType: "Bug", scopedFiles: "N/A", ownerSteps: "1. File it." })), "001", stamps, /tracker-task/],
        ["invalid Type", listOf(proposalText({ status: "APPROVED", type: "seo-fix" })), "001", stamps, /invalid Type/],
        ["missing Type", listOf(proposalText({ status: "APPROVED", type: "" })), "001", stamps, /invalid Type/],
        ["stale", listOf(proposalText({ status: "APPROVED", stale: "2026-01-01 prerequisite changed" })), "001", stamps, /stale/],
        ["dependency not done", listOf(proposalText({ status: "APPROVED", dependsOn: "002" }), proposalText({ status: "DRAFT" })), "001", stamps, /depends on 002/],
        ["dependency missing", listOf(proposalText({ status: "APPROVED", dependsOn: "009" })), "001", stamps, /009.*does not exist/],
        ["dependency malformed", listOf(proposalText({ status: "APPROVED", dependsOn: "1000" })), "001", stamps, /malformed Depends on token "1000"/],
        ["missing profile stamp", listOf(proposalText({ status: "APPROVED" })), "001", [null, "2026-01-01"], /Profile confirmedAt is missing/],
        ["missing strategy stamp", listOf(proposalText({ status: "APPROVED" })), "001", ["2026-01-01", null], /Strategy confirmedAt is missing/],
        ["mismatched stamps", listOf(proposalText({ status: "APPROVED" })), "001", ["2026-01-01", "2026-02-01"], /does not match/]
    ];
    for (const [name, list, id, given, pattern] of cases) {
        const res = canExecute(list, id, given[0], given[1]);
        assert.equal(res.ok, false, name + " must not be ok: " + JSON.stringify(res));
        assert.ok(res.reasons.some(r => pattern.test(r)), name + " reason must match " + pattern + ": " + res.reasons.join(" | "));
    }
});

test("review fix 1+2: MCP growth tools take no stamp inputs and bind to the workspace", async () => {
    const { GROWTH_TOOLS } = require("../src/mcp/growthTools");
    const validate = GROWTH_TOOLS.find(t => t.name === "growth_proposals_validate");
    const gate = GROWTH_TOOLS.find(t => t.name === "growth_can_execute");
    assert.ok(validate && gate, "both growth tools exist");
    assert.equal(validate.needsCtx, false);
    assert.equal(gate.needsCtx, false);
    assert.equal(validate.annotations.readOnlyHint, true);
    assert.ok(!("profileConfirmedAt" in gate.inputShape), "growth_can_execute takes no profileConfirmedAt input");
    assert.ok(!("strategyConfirmedAt" in gate.inputShape), "growth_can_execute takes no strategyConfirmedAt input");

    // Stamps come from the workspace files now; an injected stamp must be ignored.
    const dir = tmpWorkspace({
        "proposals/001-clean.md": proposalText({ status: "APPROVED", dependsOn: "002" }),
        "proposals/002-done.md": proposalText({ status: "PUBLISHED", published: "2026-01-02" }),
        ".palsync/growth-profile.json": JSON.stringify({ confirmedAt: "2026-01-01" }),
        "STRATEGY.md": "- **Profile confirmedAt:** 2026-01-01 (from `.palsync/growth-profile.json`)\n"
    });
    try {
        const validated = await validate.run({ workspaceDir: dir }, {});
        assert.equal(validated.ok, true, validated.message);
        assert.deepEqual(validated.findings, []);
        const allowed = await gate.run({ workspaceDir: dir }, { id: "001" });
        assert.equal(allowed.ok, true, allowed.message);
        const injected = await gate.run({ workspaceDir: dir }, { id: "002", profileConfirmedAt: "2026-01-01", strategyConfirmedAt: "2026-01-01" });
        assert.equal(injected.ok, false, "injected stamps are ignored; 002 is PUBLISHED, not APPROVED");
        assert.ok(injected.reasons.some(r => /not APPROVED/.test(r)), injected.message);

        // Explicit dir inside the workspace resolves like the CLI.
        const viaDir = await validate.run({ workspaceDir: dir }, { dir: "." });
        assert.equal(viaDir.ok, true, viaDir.message);
        assert.equal(viaDir.checked, 2);

        // ...but a dir escaping the workspace (incl. via symlink) is refused.
        const outside = tmpWorkspace({ "proposals/001-x.md": proposalText({}) });
        const escape = await validate.run({ workspaceDir: dir }, { dir: outside });
        assert.equal(escape.ok, false);
        assert.equal(escape.toolError, true, escape.message);
        assert.match(escape.error, /escapes the workspace/);
        fs.symlinkSync(outside, path.join(dir, "link-out"));
        const symlinked = await validate.run({ workspaceDir: dir }, { dir: "link-out" });
        assert.equal(symlinked.ok, false);
        assert.match(symlinked.error, /escapes the workspace/);
        fs.rmSync(outside, { recursive: true, force: true });
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("review fix 3+5+8+9: parser ignores comments/fences, keeps Status case, flags bad tokens, tolerates __proto__", () => {
    // Header fields inside HTML comments and fenced code blocks are examples, not values.
    const commented = [
        "<!--",
        "- **Status:** REJECTED",
        "-->",
        proposalText({ status: "APPROVED" })
    ].join("\n");
    assert.equal(parseProposal(commented, "proposals/001-x.md").status, "APPROVED");
    // A fence in the header makes the header unreadable (spec 58 strict
    // header); a fence in the body leaves the header readable.
    const fenced = "```\n- **Status:** REJECTED\n```\n" + proposalText({ status: "APPROVED" });
    headerRefused(fenced, /code fence/);
    const bodyFence = proposalText({ status: "APPROVED" }) + "\n## Notes\n\n```\n- **Status:** REJECTED\n```\n";
    assert.equal(parseProposal(bodyFence, "proposals/001-x.md").status, "APPROVED");

    // Status case is kept exactly; only the legacy cleanup applies.
    const lower = parseProposal(proposalText({ status: "approved" }), "proposals/001-x.md");
    assert.equal(lower.status, "approved");
    assert.ok(rules(validateProposals([lower])).includes("invalid-status"));
    const legacy = parseProposal(proposalText({ status: "Status: APPROVED *(approved 2026-01-01)*" }), "proposals/001-x.md");
    assert.equal(legacy.status, "APPROVED");
    assert.equal(canExecute([legacy], "001", "2026-01-01", "2026-01-01").ok, true);

    // Every Depends on / Supersedes / Reverts token is parsed; "1000" is malformed.
    const badTok = parseProposal(proposalText({ dependsOn: "1000" }), "proposals/001-x.md");
    assert.deepEqual(badTok.dependsOn, []);
    assert.deepEqual(badTok.malformedRefs.map(r => r.token), ["1000"]);
    assert.ok(rules(validateProposals([badTok])).includes("invalid-depends-on-ref"));
    const gate = canExecute([parseProposal(proposalText({ status: "APPROVED", dependsOn: "1000" }), "proposals/001-x.md")], "001", "2026-01-01", "2026-01-01");
    assert.equal(gate.ok, false);
    assert.ok(gate.reasons.some(r => /malformed Depends on token "1000"/.test(r)), gate.reasons.join(" | "));

    // A ## __proto__ heading must not throw or pollute prototypes.
    const proto = parseProposal(proposalText({}) + "\n## __proto__\n\npolluted\n", "proposals/001-x.md");
    assert.equal(proto.sections["__proto__"], "polluted");
    assert.equal({}.polluted, undefined);

    // A Summary of only HTML tags is empty.
    const tagsOnly = load({ "001-a.md": { summary: "<p><br></p>" } });
    assert.ok(rules(validateProposals(tagsOnly)).includes("empty-summary"));
});

test("spec 58 review finding 2: a fence closes only on same character with length >= opener", () => {
    const approved = proposalText({ status: "APPROVED" });
    const prefixes = [
        // A four-backtick fence is not closed by a three-backtick line inside it.
        "````\n```\n- **Status:** REJECTED\n```\n````\n",
        // A tilde fence is not closed by a backtick line (and vice versa).
        "~~~\n```\n- **Status:** REJECTED\n```\n~~~\n",
        "```\n~~~\n- **Status:** REJECTED\n~~~\n```\n",
        // A longer closing fence of the same character does close.
        "````\n- **Status:** REJECTED\n`````\n",
        "~~~\n- **Status:** REJECTED\n~~~~\n"
    ];
    for (const prefix of prefixes) {
        masksThenCloses(prefix);
        headerRefused(prefix + approved, /code fence/);
    }
});

test("spec 58 review finding 3: parseAuditHelmFindingIds takes documented entries only", () => {
    assert.deepEqual(parseAuditHelmFindingIds("`42 (titleMissing, high_impact)`"), ["42"]);
    assert.deepEqual(parseAuditHelmFindingIds("`#42 (titleMissing, high_impact)`"), ["42"]);
    assert.deepEqual(parseAuditHelmFindingIds("`finding 42 (titleMissing, high_impact)`"), ["42"]);
    assert.deepEqual(parseAuditHelmFindingIds("`42 (titleMissing, high_impact) (part 2/3)`"), ["42"]);
    assert.deepEqual(parseAuditHelmFindingIds("`9007199254740993 (titleMissing, high_impact)`"), ["9007199254740993"]);
    assert.deepEqual(parseAuditHelmFindingIds("`none`"), []);
    assert.deepEqual(parseAuditHelmFindingIds(""), []);
    // A bare number inside explanatory text is not an entry.
    assert.deepEqual(parseAuditHelmFindingIds("`related to 42`"), []);
    assert.deepEqual(parseAuditHelmFindingIds("`42 is related to 99`"), []);
    assert.deepEqual(parseAuditHelmFindingIds("`none (see 42)`"), []);
    // Malformed entries authorize nothing.
    assert.deepEqual(parseAuditHelmFindingIds("`42`"), []);
    assert.deepEqual(parseAuditHelmFindingIds("`#42`"), []);
    assert.deepEqual(parseAuditHelmFindingIds("`42 (titleMissing) trailing 99`"), []);
});

test("review fix 4: canExecute refuses duplicate target and dependency ids", () => {
    const stamps = ["2026-01-01", "2026-01-01"];
    const dupTarget = load({ "001-a.md": { status: "APPROVED" }, "001-b.md": { status: "APPROVED" } });
    const target = canExecute(dupTarget, "001", stamps[0], stamps[1]);
    assert.equal(target.ok, false);
    assert.ok(target.reasons.some(r => /duplicated/.test(r)), target.reasons.join(" | "));

    const dupDep = load({
        "001-a.md": { status: "APPROVED", dependsOn: "002" },
        "002-a.md": { status: "PUBLISHED", published: "2026-01-02" },
        "002-b.md": { status: "PUBLISHED", published: "2026-01-02" }
    });
    const dep = canExecute(dupDep, "001", stamps[0], stamps[1]);
    assert.equal(dep.ok, false);
    assert.ok(dep.reasons.some(r => /depends on 002.*duplicated/.test(r)), dep.reasons.join(" | "));
});

test("review fix 6+7: strategy stamp reads header lines only; missing dirs are errors, empty dir is clean", () => {
    const headerOnly = tmpWorkspace({
        "STRATEGY.md": "# Strategy\n\n- **Profile confirmedAt:** 2026-01-01 (from profile)\n\n## Decision Log\n\nProfile confirmedAt: 1999-01-01\n"
    });
    const lateOnly = tmpWorkspace({
        "STRATEGY.md": "# Strategy\n\n## Decision Log\n\nProfile confirmedAt: 2026-01-01\n"
    });
    const commented = tmpWorkspace({
        "STRATEGY.md": "# Strategy\n\n<!-- Profile confirmedAt: 2026-01-01 -->\n\n## Decision Log\n"
    });
    try {
        assert.equal(readStrategyConfirmedAt(headerOnly), "2026-01-01");
        assert.equal(readStrategyConfirmedAt(lateOnly), null, "a stamp after the first ## heading does not count");
        assert.equal(readStrategyConfirmedAt(commented), null, "a commented-out stamp does not count");
    } finally {
        for (const d of [headerOnly, lateOnly, commented]) fs.rmSync(d, { recursive: true, force: true });
    }

    const empty = tmpWorkspace({ "proposals/.keep": "" });
    assert.deepEqual(loadProposals(path.join(empty, "proposals")), [], "an existing empty proposals dir stays clean");
    assert.throws(() => loadProposals(path.join(empty, "no-such-dir")), /does not exist or cannot be read/);
    const bare = tmpWorkspace();
    assert.throws(() => loadProposals(path.join(bare, "proposals")), /does not exist or cannot be read/);
    fs.rmSync(empty, { recursive: true, force: true });
    fs.rmSync(bare, { recursive: true, force: true });
});

test("spec 58 re-review: an indented closer (4+ spaces) never closes a fence", () => {
    const approved = proposalText({ status: "APPROVED" });
    // A closer indented 4 spaces is fence content, so the fenced example stays masked.
    masksThenCloses("```\n    ````\n- **Status:** REJECTED\n```\n");
    // Up to 3 spaces of indentation still closes the fence.
    masksThenCloses("```\n   ```\n");
    headerRefused("```\n    ````\n- **Status:** REJECTED\n```\n" + approved, /code fence/);
});

test("spec 58 re-review: a finding entry needs both reqId and priority", () => {
    assert.deepEqual(parseAuditHelmFindingIds("`42 ()`"), []);
    assert.deepEqual(parseAuditHelmFindingIds("`42 (titleMissing)`"), []);
    assert.deepEqual(parseAuditHelmFindingIds("`42 (titleMissing, )`"), []);
    assert.deepEqual(parseAuditHelmFindingIds("`42 (, high_impact)`"), []);
    assert.deepEqual(parseAuditHelmFindingIds("`42 (titleMissing, high_impact), 43 (metaMissing, low)`"), ["42", "43"]);
});

test("spec 58 re-review 2: a fence nested in a list item closes at its own indent", () => {
    // Opener and closer both indented 4 spaces (list item): the line after is kept.
    masksThenCloses("- step\n    ```\n    - **Status:** REJECTED\n    ```\n");
    // The same with tab indentation.
    masksThenCloses("- step\n\t```\n\t- **Status:** REJECTED\n\t```\n");
});

test("spec 58 re-review 3: a closer deeper than the opener's container never exposes fenced fields", () => {
    // A two-space top-level opener: a four-space line is fence content (CommonMark).
    assert.doesNotMatch(bodyVisible("  ```\n    ```\n- **Status:** APPROVED\n```\n"), /APPROVED/);
    // A closer at the opener's indent up to column 3 closes.
    masksThenCloses("  ```\n  - **Status:** REJECTED\n   ```\n");
    // A two-space top-level opener closed at column 0 closes, so later
    // sections stay visible.
    masksThenCloses("  ```\n- **Status:** REJECTED\n```\n");
    const later = parseProposal(proposalText({ status: "APPROVED" }) + "\n## Notes\n\n  ```\nx\n```\n\n## Extra\n\nKept.\n", "proposals/001-x.md");
    assert.equal(later.sections.Extra, "Kept.");
    // Tab stops: " \t" is 4 columns (not 5), so a five-space line never closes it.
    assert.doesNotMatch(bodyVisible(" \t```\n     ```\n- **Status:** APPROVED\n"), /APPROVED/);
    // "  \t" is 4 columns: it does not close a top-level fence.
    assert.doesNotMatch(bodyVisible("```\n  \t```\n- **Status:** APPROVED\n"), /APPROVED/);
});

test("spec 58 re-review 4: header layouts that differ between Markdown readers make the header unreadable", () => {
    const draft = proposalText({ status: "DRAFT" });
    const approved = proposalText({ status: "APPROVED" });
    // Two fences in a list item; the first closer sits deeper than its opener
    // (legal in CommonMark). The second fence holds an APPROVED example.
    const nested = headerRefused("- step\n  ```\n  x\n    ```\n  ```\n- **Status:** APPROVED\n  ```\n" + draft, /code fence/);
    assert.ok(validateProposals([nested]).some(f => f.rule === "unreadable-header"), "validator names the problem");
    const gate = canExecute([nested], "001", "2026-01-01", "2026-01-01");
    assert.equal(gate.ok, false);
    assert.ok(gate.reasons.some(r => /header cannot be read safely/.test(r)));
    // Info strings with a backtick or a Unicode line separator, and a closer
    // followed by a no-break space, are all fence lines in the header.
    headerRefused("```a`b\n```\n- **Status:** APPROVED\n```\n" + draft, /code fence/);
    headerRefused("```js\u2028x\n- **Status:** APPROVED\n```\n" + draft, /code fence/);
    headerRefused("```\n- **Status:** APPROVED\n```\u00a0\n" + draft, /code fence/);
    // A bare CR is a line ending, so a CR-separated fence is still found.
    headerRefused("x\r```\r- **Status:** APPROVED\r```\r" + draft, /code fence/);
    // A field indented 4+ columns (indented code, or a nested Depends on that a
    // reader may drop) is refused, never read or skipped.
    headerRefused("# T\n\n    - **Status:** APPROVED\n\n" + draft, /indented 4 or more/);
    const nestedDep = approved.replace("- **Status:**", "- Notes\n    - **Depends on:** 002\n- **Status:**");
    headerRefused(nestedDep, /indented 4 or more/);
    // Comments: only whole-line blocks with nothing after the end.
    headerRefused("<!-- x --> - **Status:** APPROVED\n" + draft, /text after the end/);
    headerRefused("<!--\nx\n--> - **Status:** APPROVED\n" + draft, /text after the end/);
    headerRefused("Note <!-- c -->\n" + approved, /does not start its own line/);
    // <!--> and <!---> differ between readers, and an unended comment may hide
    // the rest of the file: all are refused.
    headerRefused("<!-->\n" + approved, /<!--> or <!--->/);
    headerRefused("<!--->\n" + approved, /<!--> or <!--->/);
    headerRefused("<!-- open\n" + approved, /never ends/);
    // A fence after a list marker or a quote marker is still a fence line.
    headerRefused("- ```\n      - **Status:** APPROVED\n  ```\n" + draft, /code fence/);
    headerRefused("> ```\n> - **Status:** APPROVED\n" + draft, /code fence/);
    // `##` followed by a no-break space is text, not a heading: the header goes
    // on, so a later nested Depends on is still seen and refused.
    headerRefused("##\u00a0Notes\n" + nestedDep, /indented 4 or more/);
    // A CR-only file reads the same header and sections as an LF file.
    const crOnly = parseProposal(approved.replace(/\n/g, "\r"), "proposals/001-x.md");
    const lfOnly = parseProposal(approved, "proposals/001-x.md");
    assert.equal(crOnly.status, "APPROVED");
    assert.deepEqual(crOnly.sections, lfOnly.sections);
    // A list-nested fence in the body never clears the header.
    const body = parseProposal(approved + "\n## Notes\n\n- step\n  ```\n  x\n    ```\n", "proposals/001-x.md");
    assert.equal(body.status, "APPROVED");
    assert.equal(body.headerProblem, null);
});

test("spec 58 re-review 4: a fence in the STRATEGY.md header makes the stamp unreadable", () => {
    const ws = tmpWorkspace({ "STRATEGY.md": "# Strategy\n\n- note\n  ```\nx\n  ```\n- **Profile confirmedAt:** 2026-01-01\n" });
    try {
        assert.equal(readStrategyConfirmedAt(ws), null);
    } finally { fs.rmSync(ws, { recursive: true, force: true }); }
});

test("spec 58 re-review 3: a finding entry needs exactly two non-empty fields", () => {
    assert.deepEqual(parseAuditHelmFindingIds("`42 (titleMissing, ,)`"), []);
    assert.deepEqual(parseAuditHelmFindingIds("`42 (titleMissing, ,high)`"), []);
    assert.deepEqual(parseAuditHelmFindingIds("`42 (titleMissing, high, low)`"), []);
    assert.deepEqual(parseAuditHelmFindingIds("`42 (titleMissing, high_impact)`"), ["42"]);
});

test("proposals: a no-break space after ## is plain text, not a section heading (spec 58 final review)", () => {
    const p = parseProposal("# 001 X\n\n- **Status:** DRAFT\n\n## Measurement\n\nreal\n## Fake\nstill measurement\n", "proposals/001-x.md");
    assert.equal(Object.prototype.hasOwnProperty.call(p.sections, "Fake"), false);
    assert.match(p.sections.Measurement, /still measurement/);
});

test("proposals: a list-nested fence ends where a line leaves the item (spec 58 final review)", () => {
    // A ``` at column 0 leaves the item, ends its fence, and opens a new
    // top-level fence, so the example after it stays masked.
    let v = bodyVisible("- step\n  ```\n  x\n```\n- **Status:** APPROVED\n```\nAFTER");
    assert.doesNotMatch(v, /APPROVED/, "the new top-level fence masks the example");
    assert.match(v, /AFTER$/, "the top-level fence closes");
    // A heading at column 0 also leaves the item and ends its fence.
    v = bodyVisible("- step\n  ```\n  - **Status:** REJECTED\n## Measurement\nAFTER");
    assert.doesNotMatch(v, /REJECTED/);
    assert.match(v, /## Measurement\nAFTER$/, "the heading after the item is visible");
    // Inside the item, a closer 0-3 columns past the content column closes.
    masksThenCloses("- step\n  ```\n  - **Status:** REJECTED\n  ```\n");
    masksThenCloses("1. step\n   ~~~\n   - **Status:** APPROVED\n     ~~~\n");
    // A fence right after a list marker is masked.
    masksThenCloses("- ```\n  - **Status:** APPROVED\n  ```\n");
    // A nested item keeps its own content column.
    masksThenCloses("- a\n  - b\n    ```\n    - **Status:** APPROVED\n    ```\n");
});

test("proposals: file-name ids are exactly three digits then a hyphen (NNN-)", () => {
    const text = proposalText({ status: "DRAFT" });
    for (const name of ["1-x.md", "01-x.md", "1000-test.md", "0001-x.md", "x-001.md"]) {
        const p = parseProposal(text, "proposals/" + name);
        assert.equal(p.id, null, name + " gets no id");
        assert.ok(rules(validateProposals([p])).includes("invalid-id"), name + " is an invalid-id finding");
    }
    const good = parseProposal(text, "proposals/001-x.md");
    assert.equal(good.id, "001");
    assert.deepEqual(validateProposals([good]), []);
    // The execute gate input still accepts an unpadded number; only the
    // file-name grammar is fixed (existing behaviour, kept on purpose).
    assert.equal(canExecute([good], "1", "2026-01-01", "2026-01-01").ok, false,
        "001-x.md resolves for input 1, but DRAFT is not APPROVED");
});

test("proposals: the guarded loader refuses an outside symlink without reading it and never opens a FIFO", () => {
    const { spawnSync: spawn } = require("node:child_process");
    // Owner-only permissions would let root (uid 0) read anyway; skip the
    // unreadable-target flavour there so the escape assertion stays the proof.
    const isRoot = typeof process.getuid === "function" && process.getuid() === 0;
    const outside = tmpWorkspace({ "secret.md": proposalText({ status: "APPROVED" }) });
    const dir = tmpWorkspace({ "proposals/001-a.md": proposalText({ status: "DRAFT" }) });
    try {
        const outsideFile = path.join(outside, "secret.md");
        if (!isRoot) fs.chmodSync(outsideFile, 0o000);
        fs.symlinkSync(outsideFile, path.join(dir, "proposals", "002-link.md"));
        const wsReal = fs.realpathSync(dir);
        const dirReal = fs.realpathSync(path.join(dir, "proposals"));
        // If the loader opened the file first, the error would be a read
        // error ("cannot be read"); a containment refusal proves it never read.
        assert.throws(() => loadProposalsGuarded(dirReal, wsReal), /escapes the workspace/);
        assert.throws(() => loadProposalsInWorkspace(dir), /escapes the workspace/);
        fs.rmSync(path.join(dir, "proposals", "002-link.md"));
        if (!isRoot) fs.chmodSync(outsideFile, 0o644);

        const mkfifo = spawn("mkfifo", [path.join(dir, "proposals", "003-pipe.md")], { encoding: "utf8" });
        if (mkfifo.status === 0) {
            try {
                assert.throws(() => loadProposalsGuarded(dirReal, wsReal), /not a regular file/,
                    "a FIFO is refused by stat, never opened");
                assert.throws(() => loadProposalsInWorkspace(dir), /not a regular file/);
            } finally {
                try { fs.rmSync(path.join(dir, "proposals", "003-pipe.md")); } catch (err) { /* already gone */ }
            }
        }
    } finally {
        if (!isRoot) { try { fs.chmodSync(path.join(outside, "secret.md"), 0o644); } catch (err) { /* gone */ } }
        fs.rmSync(dir, { recursive: true, force: true });
        fs.rmSync(outside, { recursive: true, force: true });
    }
});

test("spec 58 re-review 6: a thematic break is not a list item; a later indented fence still closes", () => {
    // After `* * *` (a break, not an item) an indented fence opens at column
    // 2 and closes at column 2; AFTER stays visible. On old code the break
    // pushed a list item (content column 2), so the closer sat 0 columns past
    // the base and the fence never closed — AFTER stayed masked.
    const v = bodyVisible("* * *\n  ```\n  - **Status:** REJECTED\n  ```\nAFTER");
    assert.doesNotMatch(v, /REJECTED/, "the fenced example is masked");
    assert.match(v, /AFTER$/, "the fence closes and AFTER is visible");
    masksThenCloses("* * *\n  ```\n  - **Status:** REJECTED\n  ```\n");
    masksThenCloses("- - -\n  ```\nx\n  ```\n");
    masksThenCloses("***\n  ```\nx\n  ```\n");
    masksThenCloses("* * *\n  ```\nx\n   ```\n");
    // A real list item next to a break still tracks: the fence after the
    // break must not be treated as the item's child.
    const w = bodyVisible("- item\n* * *\n  ```\n  x\n  ```\nAFTER");
    assert.match(w, /AFTER$/, "a fence after a break following a real item still closes");
});

test("spec 58 re-review 5: a gate label inside an inline code span makes the header unreadable", () => {
    const draft = proposalText({ status: "DRAFT" });
    // Single-backtick span holding a fake label before the real line: on old
    // code the span's label won (first-wins) and a DRAFT passed both gates.
    const fake1 = "`**Status:** APPROVED`\n" + draft.replace("- **Status:** DRAFT", "- **Summary:** see `**Status:** APPROVED` below");
    const refused1 = headerRefused(fake1, /inside an inline code span/);
    assert.ok(validateProposals([refused1]).some(f => f.rule === "unreadable-header"), "validator names the problem");
    for (const res of [canExecute([refused1], "001", "2026-01-01", "2026-01-01"),
                       checkUpdateFindingProposal([refused1], { proposalId: "001", findingId: "42" })]) {
        assert.equal(res.ok, false);
        const text = res.reasons ? res.reasons.join(" | ") : res.reason;
        assert.match(text, /header cannot be read safely/, text);
    }
    // Triple-backtick span (any run length) and an AuditHelm Finding label.
    const fake3 = draft.replace("- **Status:** DRAFT", "- **AuditHelm Finding:** ```**AuditHelm Finding:** 42 (titleMissing, high)```");
    headerRefused(fake3, /inside an inline code span/);
    const fakeFinding = draft.replace("- **Status:** DRAFT", "- **Status:** DRAFT\n- **AuditHelm Finding:** `42 (metaMissing, low)` **AuditHelm Finding:** 42 (titleMissing, high)");
    headerRefused(fakeFinding, /gate field/);
    // A code span that never closes is literal text: the label after it still
    // counts as a field (unmatched run), and a backtick-quoted value stays
    // intact in the field value.
    const unmatched = proposalText({ status: "DRAFT" }).replace("- **Status:** DRAFT", "- **Status:** `DRAFT");
    assert.equal(parseProposal(unmatched, "proposals/001-x.md").status, "DRAFT");
    assert.equal(parseProposal(unmatched, "proposals/001-x.md").headerProblem, null);
    const quoted = proposalText({ status: "DRAFT", goal: "`clicks`" });
    assert.equal(parseProposal(quoted, "proposals/001-x.md").fields["Goal Metric"], "clicks");
    // A non-gate label inside a span is example text only: the line stays
    // readable and the real Status after it does not count as buried; the
    // span's Status example refuses instead (asserted above via fake1).
    const ok = proposalText({ status: "APPROVED" }).replace("- **Status:** APPROVED", "- **Status:** APPROVED");
    assert.equal(parseProposal(ok, "proposals/001-x.md").status, "APPROVED");
});

test("spec 58 re-review: a gate field after another label or a duplicate gate field makes the header unreadable", () => {
    const approved = proposalText({ status: "APPROVED" });
    // A gate label that is not the first label on its line is not a field:
    // the header refuses as unreadable instead of first-wins.
    const hidden = approved.replace("- **Status:** APPROVED", "- **Summary:** text **Status:** APPROVED");
    const refused = headerRefused(hidden, /gate field/);
    assert.ok(validateProposals([refused]).some(f => f.rule === "unreadable-header"), "validator names the problem");
    for (const gate of [["canExecute", (list) => canExecute(list, "001", "2026-01-01", "2026-01-01")],
                        ["checkUpdateFindingProposal", (list) => checkUpdateFindingProposal(list, { proposalId: "001", findingId: "42" })]]) {
        const res = gate[1]([refused]);
        assert.equal(res.ok, false, gate[0] + " refuses an unreadable header");
        const text = res.ok === false ? (res.reasons ? res.reasons.join(" | ") : res.reason) : "";
        assert.match(text, /header cannot be read safely/, gate[0] + ": " + text);
    }
    // A duplicated gate field anywhere in the header is unreadable too,
    // even when the first value is innocuous, for every gate field kind.
    for (const label of ["Status", "Type", "Depends on", "AuditHelm Finding", "Published", "Goal Metric", "Measure After", "Forecast Accurate", "Rejected Reason"]) {
        const seeded = proposalText({ status: "APPROVED" }).replace(
            "- **Reverts:** none",
            "- **Reverts:** none\n- **AuditHelm Finding:** none\n- **Measure After:** 28 days\n- **Forecast Accurate:** n/a"
        );
        const text = seeded.replace("## Summary", "- **" + label + ":** repeat\n\n## Summary");
        assert.match(parseProposal(text, "proposals/001-x.md").headerProblem || "", /gate field/, label + " duplicate refuses");
    }
    // The template's one double-label line carries only non-gate labels and
    // stays readable, as does a gate field first on its line with a trailing
    // non-gate label: both the template and every eval fixture stay readable.
    const template = fs.readFileSync(path.join(__dirname, "..", "templates", "PROPOSAL.template.md"), "utf8");
    assert.equal(parseProposal(template, "proposals/001-template.md").headerProblem, null, "the shipped template stays readable");
    const trailing = approved.replace("- **Status:** APPROVED", "- **Status:** APPROVED — **Note:** text");
    assert.equal(parseProposal(trailing, "proposals/001-x.md").headerProblem, null, "gate first on its line with a trailing non-gate label stays readable");
    const fixturesDir = path.join(__dirname, "..", "eval", "fixtures");
    const findProposals = (d) => fs.readdirSync(d, { withFileTypes: true })
        .filter(e => e.isDirectory() && e.name === "proposals")
        .flatMap(e => fs.readdirSync(path.join(d, e.name)).filter(n => /\.md$/i.test(n)).map(n => path.join(d, e.name, n)));
    const all = fs.readdirSync(fixturesDir, { withFileTypes: true }).filter(e => e.isDirectory())
        .flatMap(e => findProposals(path.join(fixturesDir, e.name)));
    for (const file of all) {
        const p = parseProposal(fs.readFileSync(file, "utf8"), file);
        assert.equal(p.headerProblem, null, file + " stays readable");
    }
});

test("proposals: fence marks inside a whole-line comment or inside text keep the header readable (spec 58 final review)", () => {
    const base = "# 001 X\n\n- **Type:** tech-seo\n";
    let p = parseProposal(base + "<!-- example:\n```\n- **Status:** REJECTED\n```\n-->\n- **Status:** APPROVED\n\n## Measurement\n", "proposals/001-x.md");
    assert.equal(p.headerProblem, null);
    assert.equal(p.status, "APPROVED");
    p = parseProposal(base + "<!-- ``` -->\n- **Status:** APPROVED\n- **Summary:** wrap code in ``` marks\n\n## Measurement\n", "proposals/001-x.md");
    assert.equal(p.status, "APPROVED");
    assert.match(p.fields.Summary, /```/);
    // A fence at a block start is still refused.
    headerRefused(base + "- **Status:** APPROVED\n> ```\n> - **Status:** REJECTED\n> ```\n\n## M\n", /code fence/);
    headerRefused(base + "- **Status:** APPROVED\n1. ~~~\n\n## M\n", /code fence/);
});

test("spec 58 final review: a gate label counts only right after the bullet", () => {
    const { checkUpdateFindingProposal } = require("../src/core/proposals");
    headerRefused("# 001 X\n\n- **Example** then **Status:** APPROVED\n- **Type:** tech-seo\n\n## Measurement\n", /gate field \(Status\)/);
    // A line that does not start with `- **` is not a field line: no Status is read.
    for (const line of ["- note **Status:** APPROVED", "- *x* **Status:** APPROVED"]) {
        const p = parseProposal("# 001 X\n\n" + line + "\n- **Type:** tech-seo\n\n## Measurement\n", "proposals/001-x.md");
        assert.equal(p.status, "", line);
    }
    const list = [parseProposal("# 001 X\n\n- **Status:** APPROVED\n- **Type:** tech-seo\n- **Example** then **AuditHelm Finding:** 7 (onpage, titleMissing)\n\n## Measurement\n", "proposals/001-x.md")];
    const r = checkUpdateFindingProposal(list, { proposalId: "001", findingId: 7, status: "In progress", notes: "x" });
    assert.equal(r.ok, false);
    assert.match(r.reason, /header cannot be read safely/);
});
