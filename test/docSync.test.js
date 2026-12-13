"use strict";
// Doc-sync gate for spec 61: PURPOSE.md is the short product-rules home (five headings,
// at most 1,200 words), README names every shipped skill/template/env var, and no file
// outside specs/ (or node_modules) mentions the deleted master plan.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const REPO = path.resolve(__dirname, "..");

function read(rel) {
  return fs.readFileSync(path.join(REPO, rel), "utf8");
}

test("PURPOSE.md exists with the five headings and at most 1,200 words", () => {
  const purposePath = path.join(REPO, "PURPOSE.md");
  assert.ok(fs.existsSync(purposePath), "PURPOSE.md must exist");
  const text = read("PURPOSE.md");
  for (const heading of [
    "## Mission",
    "## Audience",
    "## Non-Goals",
    "## Hard Constraints",
    "## Workspace Context Files",
  ]) {
    assert.ok(text.split("\n").some(line => line.trim() === heading), `PURPOSE.md lacks heading: ${heading}`);
  }
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  assert.ok(words <= 1200, `PURPOSE.md is ${words} words (limit 1,200)`);
});

test("README names every skill directory and template file", () => {
  const readme = read("README.md");
  for (const entry of fs.readdirSync(path.join(REPO, "skills")).sort()) {
    assert.ok(readme.includes(entry), `README lacks skill: ${entry}`);
  }
  for (const entry of fs.readdirSync(path.join(REPO, "templates")).sort()) {
    assert.ok(readme.includes(entry), `README lacks template: ${entry}`);
  }
});

test("README names every PAL_GROWTH_* env var bin/install.sh reads (except internal MCP vars)", () => {
  const readme = read("README.md");
  const install = read("bin/install.sh");
  const vars = new Set([...install.matchAll(/PAL_GROWTH_[A-Z_]+/g)].map((m) => m[0]));
  for (const name of vars) {
    if (name.startsWith("PAL_GROWTH_MCP_")) continue;
    assert.ok(readme.includes(name), `README lacks env var: ${name}`);
  }
});

test("no tracked file outside specs/ mentions the deleted plan file", () => {
  // Scan only files tracked in this checkout, so sibling worktrees and ignored state never count.
  const { execFileSync } = require("node:child_process");
  const files = execFileSync("git", ["ls-files", "-z"], { cwd: REPO, encoding: "utf8" })
    .split("\0").filter(Boolean)
    .filter(rel => !rel.startsWith("specs/") && !rel.startsWith("node_modules/"));
  const needle = "MASTER_" + "PLAN";
  const hits = files.filter(rel => {
    const full = path.join(REPO, rel);
    return fs.existsSync(full) && fs.statSync(full).isFile() && fs.readFileSync(full, "utf8").includes(needle);
  });
  assert.deepEqual(hits, [], `deleted plan mentioned outside specs/: ${hits.join(", ")}`);
});

test("spec 62: every audithelm_* tool is named in seo-rules.md", () => {
  const { AUDITHELM_TOOLS } = require("../src/mcp/audithelmTools");
  const rules = read("skills/palbuilder-seo/references/seo-rules.md");
  for (const tool of AUDITHELM_TOOLS) {
    assert.ok(rules.includes(tool.name), `seo-rules.md lacks tool: ${tool.name}`);
  }
});

test("spec 62: shipped files have no pointers to unshipped files", () => {
  const dirs = ["skills", "templates"];
  const hits = [];
  for (const dir of dirs) {
    for (const entry of fs.readdirSync(path.join(REPO, dir), { recursive: true })) {
      const full = path.join(REPO, dir, entry);
      if (!fs.statSync(full).isFile()) continue;
      const text = fs.readFileSync(full, "utf8");
      if (/EVIDENCE_V3|specs\/|\bspec[- ]?[0-9]/i.test(text)) hits.push(`${dir}/${entry}`);
    }
  }
  assert.deepEqual(hits, [], `unshipped pointers in: ${hits.join(", ")}`);
});

test("spec 62: palsync bundled seo-fix skill does not exist", () => {
  assert.ok(!fs.existsSync(path.join(REPO, "node_modules/palsync/bundled-context/skills/seo-fix")));
});
