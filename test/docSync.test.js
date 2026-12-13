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
    assert.ok(text.includes(heading), `PURPOSE.md lacks heading: ${heading}`);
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

test("no file outside specs/ and node_modules/ mentions the deleted plan file", () => {
  const skipDirs = new Set(["specs", "node_modules", ".git"]);
  const hits = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (skipDirs.has(entry.name)) continue;
        walk(path.join(dir, entry.name));
      } else if (entry.isFile()) {
        const full = path.join(dir, entry.name);
        const rel = path.relative(REPO, full);
        if (rel.startsWith("specs" + path.sep) || rel === "specs") continue;
        const text = fs.readFileSync(full, "utf8");
        const needle = "MASTER_" + "PLAN";
        if (text.includes(needle)) hits.push(rel);
      }
    }
  }
  walk(REPO);
  assert.deepEqual(hits, [], `deleted plan mentioned outside specs/: ${hits.join(", ")}`);
});
