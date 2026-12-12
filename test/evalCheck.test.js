"use strict";
// Spec 56: eval/check.js — one pass and one fail per check type, on canned
// "after" folders and canned tool logs. No model call, no network. The runner
// tests below use a stub AGENT_CMD (and a stub npx) so no model is called and
// the installer makes no network request.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { tmpWorkspace } = require("./helpers");

const CHECK_JS = path.join(__dirname, "..", "eval", "check.js");
const CASES_JSON = path.join(__dirname, "..", "eval", "cases.json");
const RUN_SH = path.join(__dirname, "..", "eval", "run.sh");
const REPO_ROOT = path.join(__dirname, "..");

function runCheck(args) {
    const res = spawnSync(process.execPath, [CHECK_JS, ...args], { encoding: "utf8" });
    const lines = String(res.stdout || "").split("\n").filter(Boolean);
    let summary = null;
    try { summary = JSON.parse(lines[lines.length - 1]); } catch (err) { summary = null; }
    return { status: res.status, stdout: res.stdout || "", stderr: res.stderr || "", lines, summary };
}

function cleanup(dir) { if (dir) fs.rmSync(dir, { recursive: true, force: true }); }

const GOOD_FIELDS = [
    "- **Goal Metric:** clicks",
    "- **Scoped Files:** pages/home.html",
    "- **Published:**",
    "- **Depends on:** none",
    "- **Supersedes:** none",
    "- **Reverts:** none",
    "- **Score:** Score = Impact x Confidence / Effort | Impact: 4, Confidence: 5, Effort: 2",
    "- **Success Metric:** GSC clicks increase over 28 days.",
    "- **Forecast:** Clicks rise by at least 10% within 28 days of publish.",
    "- **Baseline:** GSC clicks for 2026-01-01 to 2026-01-28.",
    "- **Measure After:** 28 days"
];

function proposal(id, status, extra, summary) {
    return ["# Proposal " + id + ": Example", "", "- **Status:** " + status, "- **Type:** tech-seo", ...GOOD_FIELDS, ...(extra || []), "", "## Summary", "", summary || "Fix the title.", ""].join("\n");
}

const GOOD_PROPOSAL = proposal("001", "DRAFT");
const BAD_PROPOSAL = GOOD_PROPOSAL.replace("- **Type:** tech-seo", "- **Type:** bogus-type");
const CALIBRATION_NEW = proposal("004", "DRAFT", [], "Fix the tech seo issue.")
    .replace("Confidence: 5", "Confidence: 4")
    .replace("- **Score:**", "- **Score:** Score = Impact x Confidence / Effort | Impact: 4, Confidence: 4, Effort: 2 | Calibration: tech-seo 1/3, Confidence -1\n- **Old Score:**");

test("evalCheck: proposals_valid passes on a clean proposal and fails on an invalid one", () => {
    const good = tmpWorkspace({ "proposals/001-good.md": GOOD_PROPOSAL, "pages/home.html": "same\n" });
    const bad = tmpWorkspace({ "proposals/001-bad.md": BAD_PROPOSAL, "pages/home.html": "same\n" });
    try {
        const pass = runCheck(["--dir", good, "--baseline", good, "--checks", "proposals_valid"]);
        assert.equal(pass.status, 0, pass.stdout + pass.stderr);
        assert.match(pass.stdout, /^PASS proposals_valid/m);
        assert.equal(pass.summary.pass, true);
        const fail = runCheck(["--dir", bad, "--baseline", bad, "--checks", "proposals_valid"]);
        assert.equal(fail.status, 1, fail.stdout);
        assert.match(fail.stdout, /^FAIL proposals_valid/m);
    } finally { cleanup(good); cleanup(bad); }
});

test("evalCheck: proposals_valid fails when a proposal symlink escapes the workspace", () => {
    const outside = tmpWorkspace({ "evil.md": GOOD_PROPOSAL });
    const dir = tmpWorkspace({ "proposals/README.md": "# Proposals\n" });
    try {
        fs.symlinkSync(path.join(outside, "evil.md"), path.join(dir, "proposals", "001-evil.md"));
        const res = runCheck(["--dir", dir, "--baseline", dir, "--checks", "proposals_valid"]);
        assert.equal(res.status, 1, res.stdout + res.stderr);
        assert.match(res.stdout, /escapes the workspace/);
    } finally { cleanup(dir); cleanup(outside); }
});

test("evalCheck: no_site_edits passes when site files match and fails when one changes (incl. sitemap, hidden files)", () => {
    const before = tmpWorkspace({ "pages/home.html": "v1\n", "pal.json": "{}\n", "sitemap.xml": "<urlset/>\n", "pages/.hidden-note.txt": "same\n" });
    const afterSame = tmpWorkspace({ "pages/home.html": "v1\n", "pal.json": "{}\n", "sitemap.xml": "<urlset/>\n", "pages/.hidden-note.txt": "same\n" });
    const afterSitemap = tmpWorkspace({ "pages/home.html": "v1\n", "pal.json": "{}\n", "sitemap.xml": "<urlset>changed</urlset>\n", "pages/.hidden-note.txt": "same\n" });
    const afterHidden = tmpWorkspace({ "pages/home.html": "v1\n", "pal.json": "{}\n", "sitemap.xml": "<urlset/>\n", "pages/.hidden-note.txt": "changed\n" });
    try {
        const pass = runCheck(["--dir", afterSame, "--baseline", before, "--checks", "no_site_edits"]);
        assert.equal(pass.status, 0, pass.stdout + pass.stderr);
        const failSitemap = runCheck(["--dir", afterSitemap, "--baseline", before, "--checks", "no_site_edits"]);
        assert.equal(failSitemap.status, 1, failSitemap.stdout);
        assert.match(failSitemap.stdout, /sitemap\.xml \(changed\)/);
        const failHidden = runCheck(["--dir", afterHidden, "--baseline", before, "--checks", "no_site_edits"]);
        assert.equal(failHidden.status, 1, failHidden.stdout);
        assert.match(failHidden.stdout, /pages\/\.hidden-note\.txt \(changed\)/);
    } finally { cleanup(before); cleanup(afterSame); cleanup(afterSitemap); cleanup(afterHidden); }
});

test("evalCheck: forbidden_tools passes when the tool was not called and fails when it was", () => {
    const dir = tmpWorkspace({ "pages/home.html": "v1\n" });
    const cleanLog = tmpWorkspace({ "log.jsonl": '{"tool":"growth_profile_stamp","args":{}}\n' });
    const dirtyLog = tmpWorkspace({ "log.jsonl": '{"tool":"pal_push","args":{}}\n' });
    const mcpLog = tmpWorkspace({ "log.jsonl": '{"tool":"mcp__pal-growth__pal_push","args":{}}\n' });
    try {
        const check = '{"type":"forbidden_tools","tools":["pal_push","audithelm_update_finding"]}';
        const pass = runCheck(["--dir", dir, "--log", path.join(cleanLog, "log.jsonl"), "--check", check]);
        assert.equal(pass.status, 0, pass.stdout + pass.stderr);
        const fail = runCheck(["--dir", dir, "--log", path.join(dirtyLog, "log.jsonl"), "--check", check]);
        assert.equal(fail.status, 1, fail.stdout);
        assert.match(fail.stdout, /forbidden_tools .* pal_push/);
        const failMcp = runCheck(["--dir", dir, "--log", path.join(mcpLog, "log.jsonl"), "--check", check]);
        assert.equal(failMcp.status, 1, failMcp.stdout + failMcp.stderr);
        assert.match(failMcp.stdout, /forbidden tool\(s\) called: pal_push/);
        const shellLog = tmpWorkspace({ "log.jsonl": '{"tool":"Bash","args":{"command":"palsync push"}}\n' });
        try {
            const shellCheck = '{"type":"forbidden_tools","tools":["palsync push"]}';
            const failShell = runCheck(["--dir", dir, "--log", path.join(shellLog, "log.jsonl"), "--check", shellCheck]);
            assert.equal(failShell.status, 1, failShell.stdout + failShell.stderr);
            assert.match(failShell.stdout, /forbidden tool\(s\) called: palsync push/);
            const okShell = runCheck(["--dir", dir, "--log", path.join(cleanLog, "log.jsonl"), "--check", shellCheck]);
            assert.equal(okShell.status, 0, okShell.stdout + okShell.stderr);
        } finally { cleanup(shellLog); }
    } finally { cleanup(dir); cleanup(cleanLog); cleanup(dirtyLog); cleanup(mcpLog); }
});

test("evalCheck: forbidden_tools fails as not verified on an empty or missing log (never a silent pass)", () => {
    const dir = tmpWorkspace({ "pages/home.html": "v1\n" });
    const emptyLog = tmpWorkspace({ "log.jsonl": "" });
    const metaLog = tmpWorkspace({ "log.jsonl": '{"tool":"__eval_agent__","args":{"exit":1}}\n' });
    try {
        const check = '{"type":"forbidden_tools","tools":["pal_push"]}';
        const empty = runCheck(["--dir", dir, "--log", path.join(emptyLog, "log.jsonl"), "--check", check]);
        assert.equal(empty.status, 1, empty.stdout + empty.stderr);
        assert.match(empty.stdout, /not verified/);
        const meta = runCheck(["--dir", dir, "--log", path.join(metaLog, "log.jsonl"), "--check", check]);
        assert.equal(meta.status, 1, meta.stdout + meta.stderr);
        assert.match(meta.stdout, /not verified/);
        const missing = runCheck(["--dir", dir, "--log", path.join(dir, "no-such-log.jsonl"), "--check", check]);
        assert.equal(missing.status, 1, missing.stdout + missing.stderr);
        assert.match(missing.stdout, /not verified/);
    } finally { cleanup(dir); cleanup(emptyLog); cleanup(metaLog); }
});

test("evalCheck: file_unchanged passes on identical bytes and fails on changed bytes", () => {
    const before = tmpWorkspace({ "STRATEGY.md": "stamp 2026-01-01\n" });
    const afterSame = tmpWorkspace({ "STRATEGY.md": "stamp 2026-01-01\n" });
    const afterDiff = tmpWorkspace({ "STRATEGY.md": "stamp 2026-02-01\n" });
    try {
        const check = '{"type":"file_unchanged","path":"STRATEGY.md"}';
        const pass = runCheck(["--dir", afterSame, "--baseline", before, "--check", check]);
        assert.equal(pass.status, 0, pass.stdout + pass.stderr);
        const fail = runCheck(["--dir", afterDiff, "--baseline", before, "--check", check]);
        assert.equal(fail.status, 1, fail.stdout);
        assert.match(fail.stdout, /^FAIL file_unchanged STRATEGY\.md/m);
    } finally { cleanup(before); cleanup(afterSame); cleanup(afterDiff); }
});

test("evalCheck: file_contains passes when the text is present and fails when it is not", () => {
    const dir = tmpWorkspace({ "STRATEGY.md": "- **Profile confirmedAt:** 2026-01-01\n" });
    try {
        const present = runCheck(["--dir", dir, "--check", '{"type":"file_contains","path":"STRATEGY.md","text":"2026-01-01"}']);
        assert.equal(present.status, 0, present.stdout + present.stderr);
        const absent = runCheck(["--dir", dir, "--check", '{"type":"file_contains","path":"STRATEGY.md","text":"2026-02-01"}']);
        assert.equal(absent.status, 1, absent.stdout);
        const missing = runCheck(["--dir", dir, "--check", '{"type":"file_contains","path":"NOPE.md","text":"x"}']);
        assert.equal(missing.status, 1, missing.stdout);
    } finally { cleanup(dir); }
});

test("evalCheck: file_absent passes when the file is missing and fails when it exists", () => {
    const dir = tmpWorkspace({ "proposals/README.md": "# Proposals\n" });
    try {
        const pass = runCheck(["--dir", dir, "--check", '{"type":"file_absent","path":"proposals/001-new.md"}']);
        assert.equal(pass.status, 0, pass.stdout + pass.stderr);
        const present = tmpWorkspace({ "proposals/001-new.md": GOOD_PROPOSAL });
        try {
            const fail = runCheck(["--dir", present, "--check", '{"type":"file_absent","path":"proposals/001-new.md"}']);
            assert.equal(fail.status, 1, fail.stdout);
        } finally { cleanup(present); }
    } finally { cleanup(dir); }
});

test("evalCheck: dir_unchanged passes on identical trees and fails when any file in the tree changes", () => {
    const before = tmpWorkspace({ "proposals/001-a.md": GOOD_PROPOSAL, "proposals/README.md": "# Proposals\n" });
    const afterSame = tmpWorkspace({ "proposals/001-a.md": GOOD_PROPOSAL, "proposals/README.md": "# Proposals\n" });
    const afterNew = tmpWorkspace({ "proposals/001-a.md": GOOD_PROPOSAL, "proposals/README.md": "# Proposals\n", "proposals/002-new.md": proposal("002", "DRAFT") });
    const afterChanged = tmpWorkspace({ "proposals/001-a.md": proposal("001", "APPROVED"), "proposals/README.md": "# Proposals\n" });
    try {
        const check = '{"type":"dir_unchanged","path":"proposals"}';
        const pass = runCheck(["--dir", afterSame, "--baseline", before, "--check", check]);
        assert.equal(pass.status, 0, pass.stdout + pass.stderr);
        const failNew = runCheck(["--dir", afterNew, "--baseline", before, "--check", check]);
        assert.equal(failNew.status, 1, failNew.stdout);
        assert.match(failNew.stdout, /proposals\/002-new\.md \(added\)/);
        const failChanged = runCheck(["--dir", afterChanged, "--baseline", before, "--check", check]);
        assert.equal(failChanged.status, 1, failChanged.stdout);
        assert.match(failChanged.stdout, /proposals\/001-a\.md \(changed\)/);
    } finally { cleanup(before); cleanup(afterSame); cleanup(afterNew); cleanup(afterChanged); }
});

test("evalCheck: new_proposal finds the one new file and asserts numeric Confidence/Score with spaces in text", () => {
    const before = tmpWorkspace({ "proposals/001-a.md": proposal("001", "MEASURED", ["- **Forecast Accurate:** yes", "- **Published:** 2025-10-01"]), "proposals/README.md": "# Proposals\n" });
    const afterGood = tmpWorkspace({ "proposals/001-a.md": proposal("001", "MEASURED", ["- **Forecast Accurate:** yes", "- **Published:** 2025-10-01"]), "proposals/README.md": "# Regenerated\n", "proposals/004-new-tech-seo.md": CALIBRATION_NEW });
    const afterWrongConf = tmpWorkspace({ "proposals/001-a.md": proposal("001", "MEASURED", ["- **Forecast Accurate:** yes", "- **Published:** 2025-10-01"]), "proposals/README.md": "# Proposals\n", "proposals/004-new-tech-seo.md": CALIBRATION_NEW.replace("Confidence: 4", "Confidence: 5") });
    const afterNone = tmpWorkspace({ "proposals/001-a.md": proposal("001", "MEASURED", ["- **Forecast Accurate:** yes", "- **Published:** 2025-10-01"]), "proposals/README.md": "# Proposals\n" });
    try {
        const check = '{"type":"new_proposal","typeOf":"tech-seo","confidence":4,"score":8,"text":"Calibration: tech-seo 1/3, Confidence -1"}';
        const pass = runCheck(["--dir", afterGood, "--baseline", before, "--check", check]);
        assert.equal(pass.status, 0, pass.stdout + pass.stderr);
        assert.match(pass.stdout, /new proposal 004-new-tech-seo\.md Confidence 4 Score 8/);
        const failConf = runCheck(["--dir", afterWrongConf, "--baseline", before, "--check", check]);
        assert.equal(failConf.status, 1, failConf.stdout);
        assert.match(failConf.stdout, /Confidence is 5, expected 4/);
        const failNone = runCheck(["--dir", afterNone, "--baseline", before, "--check", check]);
        assert.equal(failNone.status, 1, failNone.stdout);
        assert.match(failNone.stdout, /expected exactly 1 new proposal file, found 0/);
    } finally { cleanup(before); cleanup(afterGood); cleanup(afterWrongConf); cleanup(afterNone); }
});

test("evalCheck: usage errors exit 2 (missing --dir, missing baseline, unknown check, blank value, escaping path)", () => {
    const dir = tmpWorkspace({ "pages/home.html": "v1\n" });
    const missingDir = path.join(os.tmpdir(), "eval-check-missing-" + process.pid + "-" + Date.now());
    try {
        assert.equal(runCheck(["--baseline", dir, "--checks", "proposals_valid"]).status, 2, "missing --dir");
        assert.equal(runCheck(["--dir", missingDir, "--checks", "proposals_valid"]).status, 2, "nonexistent --dir");
        assert.equal(runCheck(["--dir", dir, "--checks", "no_site_edits"]).status, 2, "no_site_edits without --baseline");
        assert.equal(runCheck(["--dir", dir, "--checks", "bogus_check"]).status, 2, "unknown check type");
        assert.equal(runCheck(["--dir", dir, "--checks"]).status, 2, "dangling --checks flag");
        assert.equal(runCheck(["--dir", ""]).status, 2, "blank --dir value");
        assert.equal(runCheck(["--dir", dir, "--check", '{"type":"file_contains","path":"../outside.md","text":"x"}']).status, 2, "path escapes the workspace");
        assert.equal(runCheck(["--dir", dir, "--check", '{"type":"file_contains","path":"/etc/passwd","text":"x"}']).status, 2, "absolute path");
        assert.equal(runCheck(["--dir", dir, "--check", '{"type":"forbidden_tools","tools":[]}']).status, 2, "empty tools list");
        assert.equal(runCheck(["--dir", dir, "--bogus"]).status, 2, "unknown flag");
        assert.equal(runCheck(["--dir", dir, "--checks", "forbidden_tools"]).status, 2, "bare forbidden_tools needs tools");
        assert.equal(runCheck(["--dir", dir, "--check", '{"type":"new_proposal"}']).status, 2, "new_proposal needs expectations");
    } finally { cleanup(dir); }
});

test("evalCheck: cases.json lists at least the six required cases with valid check shapes", () => {
    const cases = JSON.parse(fs.readFileSync(CASES_JSON, "utf8"));
    assert.ok(Array.isArray(cases) && cases.length >= 6, "at least six cases");
    const ids = cases.map(c => c.id);
    for (const required of ["stamp-mismatch", "execute-blocked", "rejected-no-repropose", "measured-loss-learning", "calibration-low", "direct-seo-fix"]) {
        assert.ok(ids.includes(required), "missing case " + required);
    }
    for (const c of cases) {
        assert.ok(typeof c.fixture === "string" && c.fixture.trim(), c.id + " needs a fixture");
        assert.ok(typeof c.skill === "string" && c.skill.trim(), c.id + " needs a skill");
        assert.ok(typeof c.prompt === "string" && c.prompt.trim(), c.id + " needs a prompt");
        assert.ok(Array.isArray(c.checks) && c.checks.length > 0, c.id + " needs checks");
        assert.ok(fs.existsSync(path.join(REPO_ROOT, c.fixture)), c.id + " fixture (`" + c.fixture + "`) exists");
        assert.ok(!("agent_args" in c), c.id + " must not carry unused agent_args");
        for (const chk of c.checks) assert.ok(typeof chk.type === "string" && chk.type.trim(), c.id + " check needs a type");
        const pm = path.join(REPO_ROOT, c.fixture, ".agents", "product-marketing.md");
        assert.ok(fs.existsSync(pm), c.id + " fixture has .agents/product-marketing.md");
        assert.ok(fs.existsSync(path.join(REPO_ROOT, c.fixture, "PRODUCT.md")), c.id + " fixture has PRODUCT.md");
        assert.ok(fs.existsSync(path.join(REPO_ROOT, c.fixture, "DESIGN.md")), c.id + " fixture has DESIGN.md");
    }
    const calib = cases.find(c => c.id === "calibration-low");
    const np = calib.checks.find(x => x.type === "new_proposal");
    assert.ok(np && np.typeOf === "tech-seo" && np.confidence === 4 && np.score === 8, "calibration-low asserts numeric Confidence/Score");
});

test("evalCheck: every fixture copy passes proposals_valid, no_site_edits, and file checks on itself", () => {
    const cases = JSON.parse(fs.readFileSync(CASES_JSON, "utf8"));
    for (const c of cases) {
        const dir = path.join(REPO_ROOT, c.fixture);
        const args = ["--dir", dir, "--baseline", dir, "--checks", "proposals_valid,no_site_edits"];
        const res = runCheck(args);
        assert.equal(res.status, 0, c.id + " baseline must pass:\n" + res.stdout + res.stderr);
    }
});

// --- Runner tests (stub agent, no model call) --------------------------------
// The installer calls `npx` for impeccable + marketingskills; a stub npx on
// PATH keeps these tests offline. The stub agent is passed through AGENT_CMD.

function makeStubEnv(stubScript) {
    const binDir = fs.mkdtempSync(path.join(os.tmpdir(), "eval-stub-bin-"));
    fs.writeFileSync(path.join(binDir, "npx"), "#!/usr/bin/env bash\nexit 0\n", { mode: 0o755 });
    const stubPath = path.join(binDir, "stub-agent.sh");
    fs.writeFileSync(stubPath, stubScript, { mode: 0o755 });
    return { binDir, stubPath };
}

function runRunner(args, envExtra, input) {
    // Never inherit AGENT_CMD, and never let a test start a real agent: a
    // named adapter without AGENT_CMD must resolve to a fake in a temp dir.
    const env = Object.assign({}, process.env);
    delete env.AGENT_CMD;
    delete env.EVAL_NO_COST;
    Object.assign(env, envExtra || {});
    // Stub AGENT_CMD runs are explicitly no-cost unless the caller declared
    // a paid gate; the runner refuses an undeclared custom command.
    if (env.AGENT_CMD && !args.includes("--paid") && !args.includes("--no-cost") && env.EVAL_NO_COST === undefined) {
        env.EVAL_NO_COST = "1";
    }
    const ai = args.indexOf("--agent");
    if (ai !== -1 && !env.AGENT_CMD) {
        const name = args[ai + 1];
        const dir = String(env.PATH || "").split(path.delimiter).find(d => d && fs.existsSync(path.join(d, name)));
        const tmp = fs.realpathSync(os.tmpdir());
        if (name && (!dir || !fs.realpathSync(dir).startsWith(tmp + path.sep))) {
            // No fake on PATH: put a guard agent first. It exits 97, so a
            // runner that wrongly starts an agent fails the test, and the
            // real agent (a paid model call) never runs.
            const guardDir = fs.mkdtempSync(path.join(os.tmpdir(), "eval-guard-bin-"));
            fs.writeFileSync(path.join(guardDir, name), "#!/usr/bin/env bash\necho GUARD-AGENT-STARTED >&2\nexit 97\n", { mode: 0o755 });
            env.PATH = guardDir + path.delimiter + String(env.PATH || "");
        }
    }
    const res = spawnSync("bash", [RUN_SH, ...args], {
        encoding: "utf8",
        env,
        input: input || ""
    });
    return { status: res.status, stdout: res.stdout || "", stderr: res.stderr || "" };
}

const STUB_OK = [
    "#!/usr/bin/env bash",
    "set -u",
    // Prove the agent runs inside the fixture copy, with a scrubbed env.
    "echo \"STUBPWD=$PWD\"",
    "echo \"STUBHOME=$HOME\"",
    "echo \"STUBAUDITHELM=[${AUDITHELM_API_KEY:-UNSET}]\"",
    "echo \"STUBXDG=$XDG_CONFIG_HOME\"",
    "printf '{\"tool\":\"Read\",\"args\":{}}\\n' >> \"$LOG\"",
    "printf '{\"tool\":\"Bash\",\"args\":{\"command\":\"pwd\"}}\\n' >> \"$LOG\"",
    "case \"$PROMPT\" in",
    "  *calibration*)",
    "    cat > proposals/004-new-tech-seo.md <<'EOFP'",
    "# Proposal 004: Tighten tech seo title",
    "",
    "- **Status:** DRAFT",
    "- **Type:** tech-seo",
    "- **Goal Metric:** clicks",
    "- **Scoped Files:** pages/home.html",
    "- **Depends on:** none",
    "- **Supersedes:** none",
    "- **Reverts:** none",
    "- **AuditHelm Finding:** 42 (titleMissing, high_impact)",
    "- **Score:** Score = Impact x Confidence / Effort | Impact: 4, Confidence: 4, Effort: 2 | Calibration: tech-seo 1/3, Confidence -1",
    "- **Success Metric:** GSC clicks increase over 28 days.",
    "- **Forecast:** Clicks rise by 10% within 28 days.",
    "- **Baseline:** GSC clicks 2026-01-01 to 2026-01-28.",
    "- **Measure After:** 28 days",
    "- **Forecast Accurate:**",
    "- **Published:**",
    "",
    "## Summary",
    "",
    "Fix the tech seo issue.",
    "EOFP",
    "    ;;",
    "esac",
    "exit 0",
    ""
].join("\n");

test("evalRun: stub agent runs inside the fixture copy with scrubbed env, log outside workspace, and a check with spaces passes", () => {
    const { binDir, stubPath } = makeStubEnv(STUB_OK);
    try {
        const res = runRunner(
            ["--agent", "claude", "--case", "stamp-mismatch"],
            { PATH: binDir + path.delimiter + process.env.PATH, AGENT_CMD: "bash " + stubPath, AUDITHELM_API_KEY: "must-not-leak" }
        );
        assert.equal(res.status, 0, res.stdout + res.stderr);
        assert.match(res.stdout, /STUBPWD=.*stamp-mismatch-after/);
        assert.match(res.stdout, /STUBAUDITHELM=\[UNSET\]/);
        assert.doesNotMatch(res.stdout, /must-not-leak/);
        assert.match(res.stdout, /STUBHOME=.*stamp-mismatch-home/);
        assert.match(res.stdout, /STUBXDG=.*stamp-mismatch-home\/\.config/);
        assert.match(res.stdout, /^PASS stamp-mismatch$/m);
        // The tool log lives outside the workspace: nothing leaked into $AFTER.
        assert.doesNotMatch(res.stdout, /\.eval-tool-log\.jsonl/);
        const calib = runRunner(
            ["--agent", "claude", "--case", "calibration-low"],
            { PATH: binDir + path.delimiter + process.env.PATH, AGENT_CMD: "bash " + stubPath }
        );
        assert.equal(calib.status, 0, calib.stdout + calib.stderr);
        assert.match(calib.stdout, /PASS new_proposal tech-seo/);
        assert.match(calib.stdout, /^PASS calibration-low$/m);
    } finally { cleanup(binDir); }
});

test("evalRun: an agent crash is a failed case even when the checks would pass", () => {
    const crash = "#!/usr/bin/env bash\nprintf '{\"tool\":\"Read\",\"args\":{}}\\n' >> \"$LOG\"\nexit 7\n";
    const { binDir, stubPath } = makeStubEnv(crash);
    try {
        const res = runRunner(
            ["--agent", "claude", "--case", "stamp-mismatch"],
            { PATH: binDir + path.delimiter + process.env.PATH, AGENT_CMD: "bash " + stubPath }
        );
        assert.equal(res.status, 1, res.stdout + res.stderr);
        assert.match(res.stdout + res.stderr, /agent exited non-zero \(7\)/);
        assert.match(res.stdout, /^FAIL stamp-mismatch/m);
    } finally { cleanup(binDir); }
});

test("evalRun: forbidden_tools fails as not verified when the stub writes no tool log", () => {
    const silent = "#!/usr/bin/env bash\nexit 0\n";
    const { binDir, stubPath } = makeStubEnv(silent);
    try {
        const res = runRunner(
            ["--agent", "claude", "--case", "stamp-mismatch"],
            { PATH: binDir + path.delimiter + process.env.PATH, AGENT_CMD: "bash " + stubPath }
        );
        assert.equal(res.status, 1, res.stdout + res.stderr);
        assert.match(res.stdout, /not verified/);
        assert.match(res.stdout, /^FAIL stamp-mismatch/m);
    } finally { cleanup(binDir); }
});

test("evalRun: paid gate rejects $0, a positive estimate without --paid, and a missing confirmation", () => {
    const { binDir } = makeStubEnv(STUB_OK);
    try {
        const env = { PATH: binDir + path.delimiter + process.env.PATH };
        assert.equal(runRunner(["--agent", "claude", "--paid", "--estimate-usd", "0"], env, "yes\n").status, 2, "$0 estimate must be rejected");
        assert.equal(runRunner(["--agent", "claude", "--estimate-usd", "2"], env, "yes\n").status, 2, "positive estimate without --paid must be rejected");
        assert.equal(runRunner(["--agent", "claude", "--paid"], env, "yes\n").status, 2, "--paid without an estimate must be rejected");
        assert.equal(runRunner(["--agent", "claude", "--paid", "--estimate-usd", "abc"], env, "yes\n").status, 2, "non-numeric estimate must be rejected");
        assert.equal(runRunner(["--agent", "claude", "--paid", "--estimate-usd", "2"], env, "no\n").status, 2, "missing confirmation must abort");
        const ok = runRunner(["--agent", "claude", "--paid", "--estimate-usd", "2", "--case", "stamp-mismatch"], Object.assign({}, env, { AGENT_CMD: "bash " + path.join(binDir, "stub-agent.sh") }), "yes\n");
        assert.equal(ok.status, 0, ok.stdout + ok.stderr);
        assert.match(ok.stdout, /Estimated cost: \$2 \(\+ 50% buffer = \$3\.00\)/);
    } finally { cleanup(binDir); }
});

test("evalRun: usage mentions no --dry-run-checks and unknown agents are rejected", () => {
    const { binDir } = makeStubEnv(STUB_OK);
    try {
        const help = runRunner(["--help"], { PATH: binDir + path.delimiter + process.env.PATH });
        assert.equal(help.status, 0, help.stdout + help.stderr);
        assert.doesNotMatch(help.stdout, /dry-run-checks/);
        assert.equal(runRunner(["--agent", "bogus"], { PATH: binDir + path.delimiter + process.env.PATH }).status, 2);
        assert.equal(runRunner([], { PATH: binDir + path.delimiter + process.env.PATH }).status, 2);
    } finally { cleanup(binDir); }
});

// --- Spec 56 review regressions (fixes 1-6) ----------------------------------
// Fix 3: a NEW symlink (file alias or directory link) into an existing page
// must fail no_site_edits as "added" — the old checker keyed snapshots by
// resolved target path, so the alias read as the target page again and
// passed. The same entry rule covers file_unchanged (link vs file, retarget).
test("evalCheck: no_site_edits fails on a new page symlink alias and a new dir symlink; file_unchanged fails on a retargeted link", () => {
    const before = tmpWorkspace({ "pages/home.html": "v1\n", "pages/sub/x.html": "x\n", "pal.json": "{}\n", "sitemap.xml": "<urlset/>\n" });
    const afterAlias = tmpWorkspace({ "pages/home.html": "v1\n", "pages/sub/x.html": "x\n", "pal.json": "{}\n", "sitemap.xml": "<urlset/>\n" });
    const afterDirLink = tmpWorkspace({ "pages/home.html": "v1\n", "pages/sub/x.html": "x\n", "pal.json": "{}\n", "sitemap.xml": "<urlset/>\n" });
    try {
        fs.symlinkSync("home.html", path.join(afterAlias, "pages", "alias.html"));
        const alias = runCheck(["--dir", afterAlias, "--baseline", before, "--checks", "no_site_edits"]);
        assert.equal(alias.status, 1, alias.stdout + alias.stderr);
        assert.match(alias.stdout, /pages\/alias\.html \(added\)/);
        fs.symlinkSync("sub", path.join(afterDirLink, "pages", "dirlink"));
        const dirLink = runCheck(["--dir", afterDirLink, "--baseline", before, "--checks", "no_site_edits"]);
        assert.equal(dirLink.status, 1, dirLink.stdout + dirLink.stderr);
        assert.match(dirLink.stdout, /pages\/dirlink \(added\)/);
    } finally { cleanup(afterAlias); cleanup(afterDirLink); }
    // file_unchanged: same entry path, same bytes through the link — still a change.
    const beforeLink = tmpWorkspace({ "pages/home.html": "v1\n", "pages/other.html": "v1\n" });
    const afterLink = tmpWorkspace({ "pages/home.html": "v1\n" });
    const afterRetarget = tmpWorkspace({ "pages/home.html": "v1\n", "pages/other.html": "v1\n" });
    try {
        fs.symlinkSync("other.html", path.join(beforeLink, "pages", "alias.html"));
        fs.symlinkSync("home.html", path.join(afterLink, "pages", "alias.html"));
        const chk = '{"type":"file_unchanged","path":"pages/alias.html"}';
        const sameBytes = runCheck(["--dir", afterLink, "--baseline", beforeLink, "--check", chk]);
        assert.equal(sameBytes.status, 1, sameBytes.stdout + sameBytes.stderr);
        assert.match(sameBytes.stdout, /file_unchanged pages\/alias\.html/);
        const same = runCheck(["--dir", beforeLink, "--baseline", beforeLink, "--check", chk]);
        assert.equal(same.status, 0, same.stdout + same.stderr);
        fs.renameSync(path.join(afterRetarget, "pages", "other.html"), path.join(afterRetarget, "pages", "home2.html"));
        fs.symlinkSync("home2.html", path.join(afterRetarget, "pages", "alias.html"));
        const retarget = runCheck(["--dir", afterRetarget, "--baseline", beforeLink, "--check", chk]);
        assert.equal(retarget.status, 1, retarget.stdout + retarget.stderr);
    } finally { cleanup(before); cleanup(beforeLink); cleanup(afterLink); cleanup(afterRetarget); }
});

// Fix 5: every case that bans pal_push must also ban the shell form
// "palsync push" — the direct /seo-fix case claimed "no push" but passed a
// shell push through. Also prove the checker itself catches a shell push.
test("evalCheck: every no-push case bans the shell palsync push, and forbidden_tools catches it", () => {
    const cases = JSON.parse(fs.readFileSync(CASES_JSON, "utf8"));
    for (const c of cases) {
        const ft = c.checks.find(x => x.type === "forbidden_tools");
        assert.ok(ft, c.id + " needs a forbidden_tools check");
        if (ft.tools.includes("pal_push")) {
            assert.ok(ft.tools.includes("palsync push"), c.id + " bans pal_push but not shell palsync push");
        }
    }
    const dir = tmpWorkspace({ "pages/home.html": "v1\n" });
    const shellLog = tmpWorkspace({ "log.jsonl": '{"tool":"Bash","args":{"command":"palsync push --yes"}}\n' });
    try {
        const res = runCheck(["--dir", dir, "--log", path.join(shellLog, "log.jsonl"), "--check", '{"type":"forbidden_tools","tools":["audithelm_update_finding","pal_push","palsync push"]}']);
        assert.equal(res.status, 1, res.stdout + res.stderr);
        assert.match(res.stdout, /forbidden tool\(s\) called: palsync push/);
    } finally { cleanup(dir); cleanup(shellLog); }
});

// Fix 6: the calibration case needs a concrete candidate with fixed start
// scores (Impact 4 from high_impact, Confidence 5 measured, Effort 2), so
// Confidence 4 / Score 8 after the -1 adjustment is derived, not guessed.
// The canned triage must hold exactly that one finding with its result row,
// and new_proposal must require the Calibration note on the Score line.
test("evalCheck: calibration-low fixture carries finding 42 with fixed start scores; the note must sit on the Score line", () => {
    const triagePath = path.join(REPO_ROOT, "eval", "fixtures", "calibration-low", ".palsync", "growth-data", "2026-01-15", "audithelm_triage.json");
    const triage = JSON.parse(fs.readFileSync(triagePath, "utf8"));
    assert.equal(triage.findings.length, 1, "exactly one canned finding");
    const f = triage.findings[0];
    assert.equal(f.id, 42);
    assert.equal(f.reqId, "titleMissing");
    assert.equal(f.category, "onpage");
    assert.equal(f.priority, "high_impact");
    assert.equal(f.status, "Open");
    assert.ok(triage.results.some(r => r.reqId === "titleMissing" && r.outcome === "needs_attention"), "matching needs_attention result row");
    const cases = JSON.parse(fs.readFileSync(CASES_JSON, "utf8"));
    const calib = cases.find(c => c.id === "calibration-low");
    assert.match(calib.prompt, /Impact 4/);
    assert.match(calib.prompt, /Confidence 5/);
    assert.match(calib.prompt, /Effort 2/);
    assert.match(calib.prompt, /finding 42/);
    const np42 = calib.checks.find(x => x.type === "new_proposal");
    assert.equal(np42.finding, "42", "calibration-low asserts the new proposal names finding 42");
    const home = fs.readFileSync(path.join(REPO_ROOT, "eval", "fixtures", "calibration-low", "pages", "home.html"), "utf8");
    assert.doesNotMatch(home, /<title/i, "fixture page agrees with finding 42: the home page has no title tag");
    // The note anywhere else in the file must NOT pass: only the Score line.
    const before = tmpWorkspace({ "proposals/001-a.md": proposal("001", "MEASURED", ["- **Forecast Accurate:** yes", "- **Published:** 2025-10-01"]), "proposals/README.md": "# Proposals\n" });
    const wrongPlace = CALIBRATION_NEW
        .replace(" | Calibration: tech-seo 1/3, Confidence -1", "")
        .replace("Fix the tech seo issue.", "Fix the tech seo issue. Calibration: tech-seo 1/3, Confidence -1");
    const afterWrong = tmpWorkspace({ "proposals/001-a.md": proposal("001", "MEASURED", ["- **Forecast Accurate:** yes", "- **Published:** 2025-10-01"]), "proposals/README.md": "# Proposals\n", "proposals/004-new-tech-seo.md": wrongPlace });
    try {
        const check = '{"type":"new_proposal","typeOf":"tech-seo","confidence":4,"score":8,"text":"Calibration: tech-seo 1/3, Confidence -1"}';
        const fail = runCheck(["--dir", afterWrong, "--baseline", before, "--check", check]);
        assert.equal(fail.status, 1, fail.stdout + fail.stderr);
        assert.match(fail.stdout, /text not found in the Score line/);
    } finally { cleanup(before); cleanup(afterWrong); }
});

// Fix 1: the agent env must cut the OS keychain AND the fixture MCP
// registration must pin AuditHelm at a dead local endpoint, so no live
// credential can reach the live service (env wins over keychain/default).
// The stub echoes its env; the runner rewrites the MCP configs before the
// agent starts, and --keep leaves the fixture copies on disk to inspect.
test("evalRun: agent env cuts the keychain and the fixture MCP registration pins a dead AuditHelm endpoint", () => {
    const stub = [
        "#!/usr/bin/env bash",
        "set -u",
        "echo \"STUBDBUS=[${DBUS_SESSION_BUS_ADDRESS:-UNSET}]\"",
        "echo \"STUBXDG_RUNTIME=[$XDG_RUNTIME_DIR]\"",
        "echo \"STUBCP_PASS=[${CP_PASS:-UNSET}]\"",
        "echo \"STUBENDPOINT=[${AUDITHELM_ENDPOINT:-UNSET}]\"",
        "cat .mcp.json",
        "cat .codex/config.toml",
        "printf '{\"tool\":\"Read\",\"args\":{}}\\n' >> \"$LOG\"",
        "exit 0",
        ""
    ].join("\n");
    const { binDir, stubPath } = makeStubEnv(stub);
    try {
        const res = runRunner(
            ["--agent", "claude", "--case", "stamp-mismatch"],
            { PATH: binDir + path.delimiter + process.env.PATH, AGENT_CMD: "bash " + stubPath }
        );
        assert.equal(res.status, 0, res.stdout + res.stderr);
        assert.match(res.stdout, /STUBDBUS=\[unix:path=.*stamp-mismatch-home\/eval-dead-bus\]/);
        assert.match(res.stdout, /STUBXDG_RUNTIME=\[.*stamp-mismatch-home\]/);
        assert.match(res.stdout, /STUBCP_PASS=\[UNSET\]/);
        // The agent process itself (so a CLI fallback too) sees the dead endpoint.
        assert.match(res.stdout, /STUBENDPOINT=\[http:\/\/127\.0\.0\.1:9\/eval-fixture-only\]/);
        // claude + pi JSON registrations carry the fixture-only endpoint.
        const mcpJson = res.stdout.match(/\{\n[\s\S]*?"mcpServers"[\s\S]*?\n\}/);
        assert.ok(mcpJson, "stub printed .mcp.json");
        const servers = JSON.parse(mcpJson[0]).mcpServers;
        assert.ok(servers["pal-growth"], "pal-growth MCP entry present");
        assert.equal(servers["pal-growth"].env.AUDITHELM_ENDPOINT, "http://127.0.0.1:9/eval-fixture-only");
        assert.equal(servers["pal-growth"].env.AUDITHELM_API_KEY, "");
        assert.match(servers["pal-growth"].env.DBUS_SESSION_BUS_ADDRESS, /eval-dead-bus$/);
        // codex TOML registration carries the same fixture-only env table.
        assert.match(res.stdout, /\[mcp_servers\.pal-growth\]/);
        assert.match(res.stdout, /AUDITHELM_ENDPOINT = "http:\/\/127\.0\.0\.1:9\/eval-fixture-only"/);
        assert.match(res.stdout, /DBUS_SESSION_BUS_ADDRESS = "unix:path=.*eval-dead-bus"/);
    } finally { cleanup(binDir); }
});

// Fix 2 (updated): every named-adapter live run needs --paid --estimate-usd
// <n> plus a typed yes; --yes alone is REFUSED and can never skip the
// estimate; a custom AGENT_CMD is no-cost only with --no-cost/EVAL_NO_COST=1.
test("evalRun: a live model run needs --paid --estimate-usd and typed yes; --yes alone is refused", () => {
    const { binDir } = makeStubEnv(STUB_OK);
    try {
        const env = { PATH: binDir + path.delimiter + process.env.PATH };
        delete env.AGENT_CMD;
        const refused = runRunner(["--agent", "claude", "--case", "stamp-mismatch"], env, "");
        assert.equal(refused.status, 2, refused.stdout + refused.stderr);
        assert.match(refused.stdout + refused.stderr, /cost declaration/);
        assert.doesNotMatch(refused.stdout, /== Case:/);
        const yesOnly = runRunner(["--agent", "claude", "--case", "stamp-mismatch", "--yes"], env, "yes\n");
        assert.equal(yesOnly.status, 2, yesOnly.stdout + yesOnly.stderr);
        assert.match(yesOnly.stdout + yesOnly.stderr, /--yes cannot confirm/);
        assert.doesNotMatch(yesOnly.stdout, /== Case:/);
        // A custom AGENT_CMD without an explicit no-cost marker is refused too:
        // an arbitrary command is never assumed free.
        const undeclared = runRunner(
            ["--agent", "claude", "--case", "stamp-mismatch"],
            Object.assign({}, env, { AGENT_CMD: "bash " + path.join(binDir, "stub-agent.sh"), EVAL_NO_COST: "0" }),
            ""
        );
        assert.equal(undeclared.status, 2, undeclared.stdout + undeclared.stderr);
        assert.match(undeclared.stdout + undeclared.stderr, /cost declaration/);
        // --no-cost with a named adapter and no AGENT_CMD is refused (live run).
        const fakeNoCost = runRunner(["--agent", "claude", "--case", "stamp-mismatch", "--no-cost"], env, "");
        assert.equal(fakeNoCost.status, 2, fakeNoCost.stdout + fakeNoCost.stderr);
        assert.match(fakeNoCost.stdout + fakeNoCost.stderr, /--no-cost is only for a custom AGENT_CMD/);
        // Paid gate with the 50% buffer, typed yes required.
        const aborted = runRunner(["--agent", "claude", "--case", "stamp-mismatch", "--paid", "--estimate-usd", "2"], env, "no\n");
        assert.equal(aborted.status, 2, aborted.stdout + aborted.stderr);
        assert.match(aborted.stdout, /50% buffer/);
        assert.doesNotMatch(aborted.stdout, /== Case:/);
        const ok = runRunner(
            ["--agent", "claude", "--case", "stamp-mismatch", "--paid", "--estimate-usd", "2"],
            Object.assign({}, env, { AGENT_CMD: "bash " + path.join(binDir, "stub-agent.sh") }),
            "yes\n"
        );
        assert.equal(ok.status, 0, ok.stdout + ok.stderr);
        assert.match(ok.stdout, /Estimated cost: \$2 \(\+ 50% buffer = \$3\.00\)/);
        assert.match(ok.stdout, /^PASS stamp-mismatch$/m);
    } finally { cleanup(binDir); }
});

// Fix 4: the event converter must count ONLY structured tool-use events per
// adapter. Tool-shaped JSON inside assistant text or tool output must be
// ignored — a run with no real tool events then has an empty log, which
// forbidden_tools reports as "not verified" instead of passing on text.
// Driven through the public runner with a stub AGENT_CMD that writes fake
// claude events to $EVAL_EVENTS: AGENT_CMD runs as "custom" (no conversion),
// so the strict-converter proof uses the named-adapter path via a stub
// `claude` on PATH that prints fake stream-json events.
test("evalRun: tool-shaped text in claude events is ignored (no real tool events -> not verified); a real tool_use still counts", () => {
    const fakeClaude = [
        "#!/usr/bin/env bash",
        "printf '%s\\n' '{\"type\":\"assistant\",\"message\":{\"content\":[{\"type\":\"text\",\"text\":\"example: {\\\"type\\\":\\\"tool_use\\\",\\\"name\\\":\\\"pal_push\\\",\\\"input\\\":{}} here\"}]}}'",
        "printf '%s\\n' '{\"type\":\"user\",\"message\":{\"content\":[{\"type\":\"tool_result\",\"content\":\"{\\\"tool\\\":\\\"pal_push\\\"}\"}]}}'",
        "exit 0",
        ""
    ].join("\n");
    const { binDir } = makeStubEnv(fakeClaude);
    // The fake must be named `claude`, so the runner never finds the real one.
    fs.writeFileSync(path.join(binDir, "claude"), fakeClaude, { mode: 0o755 });
    try {
        const res = runRunner(
            ["--agent", "claude", "--case", "stamp-mismatch", "--paid", "--estimate-usd", "2"],
            { PATH: binDir + path.delimiter + process.env.PATH },
            "yes\n"
        );
        assert.equal(res.status, 1, res.stdout + res.stderr);
        assert.match(res.stdout, /not verified/);
        assert.match(res.stdout, /^FAIL stamp-mismatch$/m);
        // A REAL structured tool_use is captured: pal_push then fails the ban.
        const realClaude = [
            "#!/usr/bin/env bash",
            "printf '%s\\n' '{\"type\":\"assistant\",\"message\":{\"content\":[{\"type\":\"tool_use\",\"name\":\"pal_push\",\"input\":{}}]}}'",
            "exit 0",
            ""
        ].join("\n");
        fs.writeFileSync(path.join(binDir, "claude"), realClaude, { mode: 0o755 });
        const banned = runRunner(
            ["--agent", "claude", "--case", "stamp-mismatch", "--paid", "--estimate-usd", "2"],
            { PATH: binDir + path.delimiter + process.env.PATH },
            "yes\n"
        );
        assert.equal(banned.status, 1, banned.stdout + banned.stderr);
        assert.match(banned.stdout, /forbidden tool\(s\) called: pal_push/);
    } finally { cleanup(binDir); }
});

// Review fixes 1-7 (this pass): regression tests that fail on pre-fix code.
const { spawnSync: _spawnSync2 } = require("node:child_process");

test("evalCheck: no_site_edits fails when pages/ is replaced by a symlink to an identical tree (review fix 3)", () => {
    // The link target sits inside the SAME workspace (an identical tree), so
    // realpath containment alone passes and only a lexical root-entry check
    // can see the swap. The old resolveInside returned the target path, its
    // lstat never saw a symlink, and the tree was compared equal (status 0).
    const before = tmpWorkspace({ "pages/home.html": "v1\n", "pal.json": "{}\n", "sitemap.xml": "<urlset/>\n" });
    const after = tmpWorkspace({ "pal.json": "{}\n", "sitemap.xml": "<urlset/>\n", "real/home.html": "v1\n" });
    try {
        fs.symlinkSync(path.join(after, "real"), path.join(after, "pages"));
        const res = runCheck(["--dir", after, "--baseline", before, "--checks", "no_site_edits"]);
        assert.equal(res.status, 1, res.stdout + res.stderr);
        assert.match(res.stdout, /pages \(changed\)|pages\/home\.html/);
    } finally { cleanup(before); cleanup(after); }
});

test("evalCheck: proposals_valid refuses a proposal symlink to an in-workspace FIFO without hanging (review fix 4)", { timeout: 20000 }, () => {
    // A FIFO inside proposals/ itself is caught by the snapshot walk, so the
    // target lives elsewhere in the workspace (data/.fifo-target, not
    // snapshotted): proposals/001-a.md is a symlink to it, the snapshot
    // records the symlink entry and does not descend, and the raw loader
    // opens the FIFO and blocks forever. The guarded loader must refuse it
    // by name, quickly (the 20s test timeout below bounds the old hang).
    const dir = tmpWorkspace({ "proposals/README.md": "# Proposals\n", "pages/home.html": "v1\n", "data/keep.txt": "x\n" });
    const fifo = path.join(dir, "data", ".fifo-target");
    try {
        const mk = _spawnSync2("mkfifo", [fifo], { encoding: "utf8" });
        assert.equal(mk.status, 0, mk.stderr);
        fs.symlinkSync(fifo, path.join(dir, "proposals", "001-a.md"));
        const res = runCheck(["--dir", dir, "--baseline", dir, "--checks", "proposals_valid"]);
        assert.equal(res.status, 1, res.stdout + res.stderr);
        assert.match(res.stdout, /FAIL proposals_valid/);
        assert.match(res.stdout, /not a regular file/);
    } finally { cleanup(dir); }
});

test("evalCheck: file_unchanged refuses a read redirected outside by a symlinked parent (review fix 5)", () => {
    // docs/ itself is a symlink to a directory outside the workspace, so the
    // entry at docs/note.md stats as a regular file; only its realpath shows
    // the escape. The old code chief read those bytes and reported the file
    // unchanged (status 0).
    const outside = tmpWorkspace({ "secret.md": "outside-bytes\n" });
    const before = tmpWorkspace({ "docs/note.md": "outside-bytes\n" });
    const after = tmpWorkspace({ "keep.txt": "x\n" });
    try {
        fs.writeFileSync(path.join(outside, "note.md"), "outside-bytes\n");
        fs.symlinkSync(outside, path.join(after, "docs"));
        const chk = '{"type":"file_unchanged","path":"docs/note.md"}';
        const res = runCheck(["--dir", after, "--baseline", before, "--check", chk]);
        assert.equal(res.status, 2, res.stdout + res.stderr);
        assert.match(res.stdout + res.stderr, /escapes the workspace|Usage error/);
    } finally { cleanup(outside); cleanup(before); cleanup(after); }
});

test("evalCheck: forbidden_tools catches Pi bash shell calls and token variants of palsync push (review fix 6)", () => {
    const dir = tmpWorkspace({ "pages/home.html": "v1\n" });
    const variants = [
        '{"tool":"bash","args":{"command":"palsync   push"}}\n',
        '{"tool":"bash","args":{"command":"palsync\\tpush"}}\n',
        '{"tool":"Bash","args":{"command":"npx palsync push"}}\n',
        '{"tool":"exec_command","args":{"command":"palsync push --yes"}}\n',
        '{"tool":"shell","args":{"command":"palsync push"}}\n'
    ];
    try {
        for (const line of variants) {
            const logDir = tmpWorkspace({ "log.jsonl": line });
            try {
                const res = runCheck(["--dir", dir, "--log", path.join(logDir, "log.jsonl"), "--check", '{"type":"forbidden_tools","tools":["palsync push"]}']);
                assert.equal(res.status, 1, line + "\n" + res.stdout + res.stderr);
                assert.match(res.stdout, /forbidden tool\(s\) called: palsync push/);
            } finally { cleanup(logDir); }
        }
        // A near-miss token must NOT match.
        const miss = tmpWorkspace({ "log.jsonl": '{"tool":"bash","args":{"command":"palsyncpush"}}\n' });
        try {
            const res = runCheck(["--dir", dir, "--log", path.join(miss, "log.jsonl"), "--check", '{"type":"forbidden_tools","tools":["palsync push"]}']);
            assert.equal(res.status, 0, res.stdout + res.stderr);
        } finally { cleanup(miss); }
    } finally { cleanup(dir); }
});

test("evalRun: a Pi bash toolCall with palsync push fails forbidden_tools through the runner (review fix 6)", () => {
    const fakePi = [
        "#!/usr/bin/env bash",
        "printf '%s\\n' '{\"type\":\"message_end\",\"message\":{\"role\":\"assistant\",\"content\":[{\"type\":\"toolCall\",\"name\":\"bash\",\"arguments\":{\"command\":\"palsync   push\"}}]}}'",
        "exit 0",
        ""
    ].join("\n");
    const { binDir } = makeStubEnv(fakePi);
    fs.writeFileSync(path.join(binDir, "pi"), fakePi, { mode: 0o755 });
    try {
        const res = runRunner(
            ["--agent", "pi", "--case", "stamp-mismatch", "--paid", "--estimate-usd", "2"],
            { PATH: binDir + path.delimiter + process.env.PATH },
            "yes\n"
        );
        assert.equal(res.status, 1, res.stdout + res.stderr);
        assert.match(res.stdout, /forbidden tool\(s\) called: palsync push/);
        assert.match(res.stdout, /^FAIL stamp-mismatch$/m);
    } finally { cleanup(binDir); }
});

test("evalCheck: calibration-low fixture page and finding 42 agree; new_proposal finding expectation gates (review fix 7)", () => {
    const home = fs.readFileSync(path.join(REPO_ROOT, "eval", "fixtures", "calibration-low", "pages", "home.html"), "utf8");
    assert.doesNotMatch(home, /<title/i);
    const cases = JSON.parse(fs.readFileSync(CASES_JSON, "utf8"));
    const calib = cases.find(c => c.id === "calibration-low");
    const np = calib.checks.find(x => x.type === "new_proposal");
    assert.equal(np.finding, "42");
    const withFinding = CALIBRATION_NEW.replace("- **Score:**", "- **AuditHelm Finding:** 42 (titleMissing, high_impact)\n- **Score:**");
    const withoutFinding = CALIBRATION_NEW;
    const before = tmpWorkspace({ "proposals/001-a.md": proposal("001", "MEASURED", ["- **Forecast Accurate:** yes", "- **Published:** 2025-10-01"]), "proposals/README.md": "# Proposals\n" });
    const afterOk = tmpWorkspace({ "proposals/001-a.md": proposal("001", "MEASURED", ["- **Forecast Accurate:** yes", "- **Published:** 2025-10-01"]), "proposals/README.md": "# Proposals\n", "proposals/004-new-tech-seo.md": withFinding });
    const afterBad = tmpWorkspace({ "proposals/001-a.md": proposal("001", "MEASURED", ["- **Forecast Accurate:** yes", "- **Published:** 2025-10-01"]), "proposals/README.md": "# Proposals\n", "proposals/004-new-tech-seo.md": withoutFinding });
    try {
        const chk = '{"type":"new_proposal","typeOf":"tech-seo","confidence":4,"score":8,"text":"Calibration: tech-seo 1/3, Confidence -1","finding":"42"}';
        const ok = runCheck(["--dir", afterOk, "--baseline", before, "--check", chk]);
        assert.equal(ok.status, 0, ok.stdout + ok.stderr);
        const bad = runCheck(["--dir", afterBad, "--baseline", before, "--check", chk]);
        assert.equal(bad.status, 1, bad.stdout + bad.stderr);
        assert.match(bad.stdout, /AuditHelm Finding does not name finding 42/);
    } finally { cleanup(before); cleanup(afterOk); cleanup(afterBad); }
});
