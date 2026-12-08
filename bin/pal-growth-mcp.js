#!/usr/bin/env node
"use strict";
// stdio entry point for the pal-growth MCP server. The installer registers this script
// (through the pal-growth-mcp bin name) with Claude Code, Codex, and Pi.
require("../src/mcp/server").main().catch(err => {
    try { process.stderr.write("[pal-growth-mcp] fatal: " + (err && err.stack ? err.stack : err) + "\n"); } catch (e) { /* stderr gone */ }
    process.exit(1);
});
