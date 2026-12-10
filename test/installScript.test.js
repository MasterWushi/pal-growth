"use strict";
// bin/install.sh runs end to end against a throwaway pal-growth checkout and target workspace.
// `npx` and `npm` are stubs on PATH, so these tests never touch the network: they pin the
// runtime bootstrap (npm install --omit=dev only when node_modules is missing), the palsync
// SEO-skill collision stop, and the MCP config merges (JSON errors are fatal; TOML merges the
// quoted header too and stays idempotent).
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const REPO = path.resolve(__dirname, "..");
const SKILLS = [
    "growth-init", "seo-direction", "growth-propose", "growth-execute", "growth-measure", "growth-export", "growth-report",
    "audithelm-init", "palbuilder-seo", "seo-autofix", "seo-fix", "seo-geo", "seo-migrate", "seo-verify"
];
const TEMPLATES = ["CLAUDE.growth.md", "STRATEGY.template.md", "PROPOSAL.template.md", "BLUEPRINTS.md", "PLAYBOOKS.md", "CHECKLIST.template.md", "WORKSHEETS.template.md"];

function tmpDir() {
    return fs.mkdtempSync(path.join(os.tmpdir(), "pal-growth-install-"));
}

// A minimal pal-growth checkout: the real installer, a fake MCP entry point, every skill the
// installer copies, and the templates. node_modules is optional so the bootstrap path is testable.
function makeRepo(tmp, { nodeModules = false } = {}) {
    const repo = path.join(tmp, "pal-growth");
    fs.mkdirSync(path.join(repo, "bin"), { recursive: true });
    fs.copyFileSync(path.join(REPO, "bin", "install.sh"), path.join(repo, "bin", "install.sh"));
    fs.writeFileSync(path.join(repo, "bin", "pal-growth-mcp.js"), "// fixture\n");
    for (const skill of SKILLS) {
        fs.mkdirSync(path.join(repo, "skills", skill), { recursive: true });
        fs.writeFileSync(path.join(repo, "skills", skill, "SKILL.md"), "---\nname: " + skill + "\ndescription: fixture\n---\n");
    }
    fs.mkdirSync(path.join(repo, "templates"));
    for (const t of TEMPLATES) {
        const body = t === "CLAUDE.growth.md"
            ? "<!-- pal-growth:start -->\nfixture rules\n<!-- pal-growth:end -->\n"
            : "fixture\n";
        fs.writeFileSync(path.join(repo, "templates", t), body);
    }
    if (nodeModules) fs.mkdirSync(path.join(repo, "node_modules"));
    return repo;
}

// A PATH with a node symlink, a no-op npx, and an npm stub. `npm root -g` answers from
// PAL_GROWTH_TEST_NPM_ROOT; `npm install` records the call and creates node_modules in $PWD.
function makeBin(tmp) {
    const bin = path.join(tmp, "bin");
    fs.mkdirSync(bin);
    fs.symlinkSync(process.execPath, path.join(bin, "node"));
    fs.writeFileSync(path.join(bin, "npx"), "#!/usr/bin/env bash\nexit 0\n", { mode: 0o755 });
    fs.writeFileSync(path.join(bin, "npm"), [
        "#!/usr/bin/env bash",
        "if [ \"$1\" = \"root\" ] && [ \"$2\" = \"-g\" ]; then",
        "  printf '%s\\n' \"${PAL_GROWTH_TEST_NPM_ROOT:-}\"",
        "  exit 0",
        "fi",
        "printf '%s %s\\n' \"$PWD\" \"$*\" >> \"${PAL_GROWTH_TEST_NPM_LOG:?}\"",
        "if [ \"$1\" = \"install\" ]; then mkdir -p \"$PWD/node_modules\"; fi",
        ""
    ].join("\n"), { mode: 0o755 });
    return bin;
}

function runInstall(script, cwd, env) {
    return spawnSync("/bin/bash", [script], { cwd, encoding: "utf8", env: Object.assign({}, process.env, env) });
}

function readJson(file) {
    return JSON.parse(fs.readFileSync(file, "utf8"));
}

function testEnv(tmp, bin, extra = {}) {
    return Object.assign({
        PATH: bin + path.delimiter + "/usr/bin" + path.delimiter + "/bin",
        PAL_GROWTH_TEST_NPM_LOG: path.join(tmp, "npm.log"),
        PAL_GROWTH_TEST_NPM_ROOT: path.join(tmp, "empty-global-root")
    }, extra);
}

function npmCalls(tmp) {
    const file = path.join(tmp, "npm.log");
    return fs.existsSync(file) ? fs.readFileSync(file, "utf8").trim().split("\n").filter(Boolean) : [];
}

test("install: missing node_modules is installed with npm install --omit=dev in the checkout", () => {
    const tmp = tmpDir();
    try {
        const repo = makeRepo(tmp);
        const ws = path.join(tmp, "ws");
        fs.mkdirSync(ws);
        fs.writeFileSync(path.join(ws, ".mcp.json"), JSON.stringify({ mcpServers: { palsync: { command: "palsync-mcp" } } }, null, 2) + "\n");
        const bin = makeBin(tmp);
        const env = testEnv(tmp, bin, { PAL_GROWTH_PROVIDERS: "claude" });

        const run = runInstall(path.join(repo, "bin", "install.sh"), ws, env);
        assert.equal(run.status, 0, run.stderr);

        const calls = npmCalls(tmp);
        assert.equal(calls.length, 1, "one dependency install on the first run: " + calls.join(" | "));
        assert.match(calls[0], /^.*pal-growth '?install --omit=dev/);
        assert.ok(fs.existsSync(path.join(repo, "node_modules")), "dependencies must land in the pal-growth checkout");

        const cfg = readJson(path.join(ws, ".mcp.json"));
        assert.ok(cfg.mcpServers.palsync, "another server must survive the merge");
        assert.equal(cfg.mcpServers["pal-growth"].command, process.execPath);
        assert.deepEqual(cfg.mcpServers["pal-growth"].args, [path.join(repo, "bin", "pal-growth-mcp.js")]);
        assert.equal(cfg.mcpServers["pal-growth"].env.PAL_GROWTH_WORKSPACE, ws);

        // Second run: node_modules exists, so no second npm install, and the merge is idempotent.
        const again = runInstall(path.join(repo, "bin", "install.sh"), ws, env);
        assert.equal(again.status, 0, again.stderr);
        assert.equal(npmCalls(tmp).length, 1, "a populated checkout must not re-install dependencies");
        const second = readJson(path.join(ws, ".mcp.json"));
        assert.ok(second.mcpServers.palsync, "the second merge must keep other servers");
        assert.equal((fs.readFileSync(path.join(ws, "CLAUDE.md"), "utf8").match(/<!-- pal-growth:start -->/g) || []).length, 1);
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

test("install: invalid JSON MCP config stops with the file name and is left untouched", () => {
    const tmp = tmpDir();
    try {
        const repo = makeRepo(tmp, { nodeModules: true });
        const ws = path.join(tmp, "ws");
        fs.mkdirSync(ws);
        const config = '{\n  "mcpServers": { "palsync": { "command": "palsync-mcp" } },\n  broken\n}\n';
        fs.writeFileSync(path.join(ws, ".mcp.json"), config);
        const bin = makeBin(tmp);

        const run = runInstall(path.join(repo, "bin", "install.sh"), ws, testEnv(tmp, bin, { PAL_GROWTH_PROVIDERS: "claude" }));
        assert.notEqual(run.status, 0, "an unreadable config must fail the install");
        assert.match(run.stderr, /\.mcp\.json/);
        assert.equal(fs.readFileSync(path.join(ws, ".mcp.json"), "utf8"), config, "the broken file must not be rewritten");
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

test("install: TOML merge replaces a quoted pal-growth table and stays idempotent", () => {
    const tmp = tmpDir();
    try {
        const repo = makeRepo(tmp, { nodeModules: true });
        const ws = path.join(tmp, "ws");
        fs.mkdirSync(path.join(ws, ".codex"), { recursive: true });
        const toml = [
            "[mcp_servers.palsync]",
            'command = "palsync-mcp"',
            "",
            '[mcp_servers."pal-growth"]',
            'command = "old-node"',
            'args = ["old-script.js"]',
            "",
            "[mcp_servers.palsync.env]",
            'PALSYNC_WORKSPACE = "/old"',
            ""
        ].join("\n");
        fs.writeFileSync(path.join(ws, ".codex", "config.toml"), toml);
        const bin = makeBin(tmp);
        const env = testEnv(tmp, bin, { PAL_GROWTH_PROVIDERS: "codex" });

        for (let i = 0; i < 2; i++) {
            const run = runInstall(path.join(repo, "bin", "install.sh"), ws, env);
            assert.equal(run.status, 0, run.stderr);
            const text = fs.readFileSync(path.join(ws, ".codex", "config.toml"), "utf8");
            const headers = text.split(/\r?\n/).filter(line =>
                /^\s*\[mcp_servers\.(?:"pal-growth"|pal-growth)(?:\.[^\]]*)?\]\s*$/.test(line));
            assert.equal(headers.length, 1, "exactly one pal-growth table after run " + (i + 1) + ":\n" + text);
            assert.equal(headers[0].trim(), "[mcp_servers.pal-growth]", "the canonical header replaces the quoted one");
            assert.match(text, /\[mcp_servers\.palsync\]/, "the palsync table must survive");
            assert.doesNotMatch(text, /old-node|old-script\.js/, "the stale quoted table body must be removed");
            assert.match(text, /PALSYNC_WORKSPACE = "\/old"/, "palsync's subtable must survive");
        }
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

test("install: an installed palsync that still ships the SEO skills stops the install", () => {
    const tmp = tmpDir();
    try {
        const repo = makeRepo(tmp, { nodeModules: true });
        const ws = path.join(tmp, "ws");
        fs.mkdirSync(ws);
        const bin = makeBin(tmp);
        const oldPalsync = path.join(tmp, "palsync-0.30.0");
        fs.mkdirSync(path.join(oldPalsync, "bin"), { recursive: true });
        fs.mkdirSync(path.join(oldPalsync, "bundled-context", "skills", "seo-fix"), { recursive: true });
        fs.writeFileSync(path.join(oldPalsync, "bin", "palsync.js"), "#!/usr/bin/env node\n");
        fs.symlinkSync(path.join(oldPalsync, "bin", "palsync.js"), path.join(bin, "palsync"));

        const blocked = runInstall(path.join(repo, "bin", "install.sh"), ws, testEnv(tmp, bin, { PAL_GROWTH_PROVIDERS: "claude" }));
        assert.notEqual(blocked.status, 0, "an old palsync must block the install");
        assert.match(blocked.stderr, /palsync still ships the SEO skills; update palsync to a build without them before installing pal-growth/);

        const override = runInstall(path.join(repo, "bin", "install.sh"), ws,
            testEnv(tmp, bin, { PAL_GROWTH_PROVIDERS: "claude", PAL_GROWTH_SKIP_PALSYNC_CHECK: "1" }));
        assert.equal(override.status, 0, override.stderr);
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

test("install: the palsync check falls back to the global npm root", () => {
    const tmp = tmpDir();
    try {
        const repo = makeRepo(tmp, { nodeModules: true });
        const ws = path.join(tmp, "ws");
        fs.mkdirSync(ws);
        const globalRoot = path.join(tmp, "global-root");
        fs.mkdirSync(path.join(globalRoot, "palsync", "bundled-context", "skills", "seo-fix"), { recursive: true });
        const bin = makeBin(tmp);

        const run = runInstall(path.join(repo, "bin", "install.sh"), ws,
            testEnv(tmp, bin, { PAL_GROWTH_PROVIDERS: "claude", PAL_GROWTH_TEST_NPM_ROOT: globalRoot }));
        assert.notEqual(run.status, 0, "the npm root -g fallback must find the old palsync");
        assert.match(run.stderr, /palsync still ships the SEO skills/);
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

test("install: retired seo-triage/seo-striking are not installed and pal-growth copies are removed on re-install", () => {
    const tmp = tmpDir();
    try {
        const repo = makeRepo(tmp, { nodeModules: true });
        const ws = path.join(tmp, "ws");
        fs.mkdirSync(ws);
        const bin = makeBin(tmp);
        const env = testEnv(tmp, bin, { PAL_GROWTH_PROVIDERS: "claude" });
        const run = runInstall(path.join(repo, "bin", "install.sh"), ws, env);
        assert.equal(run.status, 0, run.stderr);
        for (const skill of ["seo-triage", "seo-striking"]) {
            assert.equal(fs.existsSync(path.join(ws, ".agents", "skills", skill)), false, skill + " not installed under .agents");
            assert.equal(fs.existsSync(path.join(ws, ".claude", "skills", skill)), false, skill + " not installed under .claude");
        }
        // Seed a pal-growth-shaped retired install, then re-install: it must be removed.
        for (const skill of ["seo-triage", "seo-striking"]) {
            fs.mkdirSync(path.join(ws, ".agents", "skills", skill), { recursive: true });
            fs.writeFileSync(path.join(ws, ".agents", "skills", skill, "SKILL.md"), "---\nname: " + skill + "\n---\n");
            fs.mkdirSync(path.join(ws, ".claude", "skills"), { recursive: true });
            fs.symlinkSync("../../.agents/skills/" + skill, path.join(ws, ".claude", "skills", skill));
        }
        const again = runInstall(path.join(repo, "bin", "install.sh"), ws, env);
        assert.equal(again.status, 0, again.stderr);
        for (const skill of ["seo-triage", "seo-striking"]) {
            assert.equal(fs.existsSync(path.join(ws, ".agents", "skills", skill)), false, skill + " removed on re-install");
            assert.equal(fs.existsSync(path.join(ws, ".claude", "skills", skill)), false, skill + " symlink removed on re-install");
        }
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

test("install: a palsync-shaped seo-triage copy is left alone on re-install", () => {
    const tmp = tmpDir();
    try {
        const repo = makeRepo(tmp, { nodeModules: true });
        const ws = path.join(tmp, "ws");
        fs.mkdirSync(ws);
        const bin = makeBin(tmp);
        // Palsync shape: real dirs under both roots, no pal-growth symlink.
        for (const root of [".agents", ".claude"]) {
            const dir = path.join(ws, root, "skills", "seo-triage");
            fs.mkdirSync(dir, { recursive: true });
            fs.writeFileSync(path.join(dir, "SKILL.md"), "palsync copy\n");
        }
        const run = runInstall(path.join(repo, "bin", "install.sh"), ws,
            testEnv(tmp, bin, { PAL_GROWTH_PROVIDERS: "claude" }));
        assert.equal(run.status, 0, run.stderr);
        assert.equal(fs.readFileSync(path.join(ws, ".agents", "skills", "seo-triage", "SKILL.md"), "utf8"), "palsync copy\n",
            "palsync-owned copy must survive");
        assert.equal(fs.readFileSync(path.join(ws, ".claude", "skills", "seo-triage", "SKILL.md"), "utf8"), "palsync copy\n",
            "palsync-owned Claude copy must survive");
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

test("install: PAL_GROWTH_PROFILE=design installs only impeccable and writes nothing else", () => {
    const tmp = tmpDir();
    try {
        const repo = makeRepo(tmp);
        const ws = path.join(tmp, "ws");
        fs.mkdirSync(ws);
        const bin = makeBin(tmp);
        // npx stub that records its arguments and fakes an impeccable install with a live ref.
        fs.writeFileSync(path.join(bin, "npx"), [
            "#!/usr/bin/env bash",
            "echo \"$*\" >> \"$PAL_GROWTH_TEST_NPM_LOG.npx\"",
            "mkdir -p .claude/skills/impeccable/reference",
            "echo keep > .claude/skills/impeccable/reference/typography.md",
            "echo drop > .claude/skills/impeccable/reference/live.md",
            ""
        ].join("\n"), { mode: 0o755 });
        const run = runInstall(path.join(repo, "bin", "install.sh"), ws,
            testEnv(tmp, bin, { PAL_GROWTH_PROFILE: "design", PAL_GROWTH_PROVIDERS: "claude" }));
        assert.equal(run.status, 0, run.stderr);
        assert.ok(fs.existsSync(path.join(ws, ".claude/skills/impeccable/reference/typography.md")));
        assert.ok(!fs.existsSync(path.join(ws, ".claude/skills/impeccable/reference/live.md")), "live refs must be pruned");
        for (const f of ["CLAUDE.md", ".mcp.json", ".agents/growth-templates", ".agents/skills/seo-fix"]) {
            assert.ok(!fs.existsSync(path.join(ws, f)), f + " must not exist in design mode");
        }
        assert.equal(npmCalls(tmp).length, 0, "design mode must not run npm install");
        assert.match(fs.readFileSync(path.join(tmp, "npm.log.npx"), "utf8"), /impeccable install/);
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

test("install: an unknown PAL_GROWTH_PROFILE fails", () => {
    const tmp = tmpDir();
    try {
        const repo = makeRepo(tmp, { nodeModules: true });
        const ws = path.join(tmp, "ws");
        fs.mkdirSync(ws);
        const run = runInstall(path.join(repo, "bin", "install.sh"), ws,
            testEnv(tmp, makeBin(tmp), { PAL_GROWTH_PROFILE: "bogus" }));
        assert.equal(run.status, 1);
        assert.match(run.stderr, /PAL_GROWTH_PROFILE/);
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});
