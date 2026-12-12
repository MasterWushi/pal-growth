#!/usr/bin/env bash
# Opt-in offline eval runner (spec 56). Never run by `npm test`.
# Copies each fixture to mktemp -d, installs pal-growth there with
# PAL_GROWTH_WORKSPACE, runs the agent INSIDE the fixture copy (subshell
# `cd "$AFTER"`) in a scrubbed environment, saves the tool-call log OUTSIDE
# the agent-writable workspace, then calls eval/check.js. Before any paid run
# it requires a positive --estimate-usd plus --paid and asks for `yes`.
# It never runs bin/install.sh in the repo root, and never calls a paid
# AuditHelm action: the fixtures hold canned data and refresh:true is forbidden.
#
# Tool-log capture per agent (events go to $EVAL_EVENTS outside $AFTER, then a
# small node converter writes the JSONL tool log check.js reads):
#   claude: `claude -p --output-format stream-json --verbose` assistant tool_use.
#   codex:  `codex exec --json --skip-git-repo-check -C "$AFTER"` item events.
#   pi:     `pi -p --mode json` message events with assistant toolCall blocks.
# Override the whole invocation with AGENT_CMD: a bash command string run in
# $AFTER with $PROMPT, $LOG, $EVAL_EVENTS, $AFTER and $EVAL_HOME in scope; it
# must append one JSON line per tool call to $LOG (see eval/README.md). If an
# adapter cannot capture tool events, forbidden_tools fails as "not verified"
# instead of passing.
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
AGENT=""
CASE_ID=""
ESTIMATE_USD=""
PAID="false"
KEEP="false"

usage() {
  cat <<'EOF'
Usage: eval/run.sh --agent claude|codex|pi [--case <id>] [--paid --estimate-usd <n>] [--keep]

  --agent <name>       Agent command to run (claude, codex, or pi).
  --case <id>          Run only this case id from eval/cases.json.
  --estimate-usd <n>   Paid-run cost estimate in USD; must be a positive number.
  --paid               Mark the run paid: needs a positive --estimate-usd, then
                       prints the estimate with a 50% buffer and asks for `yes`.
  --keep               Keep the temp work dirs (prints their paths).
  --help               Show this help.

Env: AGENT_CMD overrides the agent invocation (run inside the fixture copy;
     sees $PWD, $PROMPT, $LOG, $EVAL_EVENTS, $AFTER, $EVAL_HOME). AUDITHELM_*
     variables are unset for the agent and HOME points at a temp dir, so the
     live keychain and AuditHelm credentials are unreachable.
Exit: 0 all cases pass, 1 a case failed, 2 usage error.
EOF
}

die() { echo "error: $*" >&2; exit 2; }

while [ $# -gt 0 ]; do
  case "$1" in
    --agent)
      [ $# -ge 2 ] || die "--agent needs a value"
      [ -n "$2" ] || die "--agent needs a non-blank value"
      AGENT="$2"; shift 2 ;;
    --case)
      [ $# -ge 2 ] || die "--case needs a value"
      [ -n "$2" ] || die "--case needs a non-blank value"
      CASE_ID="$2"; shift 2 ;;
    --estimate-usd)
      [ $# -ge 2 ] || die "--estimate-usd needs a value"
      [ -n "$2" ] || die "--estimate-usd needs a non-blank value"
      ESTIMATE_USD="$2"; shift 2 ;;
    --paid) PAID="true"; shift ;;
    --keep) KEEP="true"; shift ;;
    --help|-h) usage; exit 0 ;;
    *) die "unknown argument: $1" ;;
  esac
done

case "$AGENT" in
  claude|codex|pi) ;;
  "") die "--agent claude|codex|pi is required" ;;
  *) die "--agent must be claude, codex, or pi (got: $AGENT)" ;;
esac

command -v node >/dev/null 2>&1 || die "node is required"

# Paid gate (strict): a paid run needs --paid AND a positive estimate, and a
# positive estimate without --paid is a usage error. $0 is never accepted.
if [ "$PAID" = "true" ] || [ -n "$ESTIMATE_USD" ]; then
  case "$ESTIMATE_USD" in
    ''|*[!0-9.]*|.*|*.|*.*.*) die "--paid needs a positive --estimate-usd like 2 or 2.50 (got: '${ESTIMATE_USD}')" ;;
  esac
  awk -v n="$ESTIMATE_USD" 'BEGIN{exit !(n > 0)}' || die "--estimate-usd must be positive (got: $ESTIMATE_USD); \$0 estimates are rejected"
  [ "$PAID" = "true" ] || die "a positive --estimate-usd marks a paid run; add --paid to confirm it"
  BUFFERED="$(awk -v n="$ESTIMATE_USD" 'BEGIN{printf "%.2f", n * 1.5}')"
  echo "Paid eval run for --agent $AGENT${CASE_ID:+ --case $CASE_ID}"
  echo "Estimated cost: \$$ESTIMATE_USD (+ 50% buffer = \$$BUFFERED)"
  printf "Type yes to continue: "
  read -r ANSWER || ANSWER=""
  [ "$ANSWER" = "yes" ] || { echo "Aborted: confirmation not given."; exit 2; }
fi

# Resolve the agent command: AGENT_CMD wins; otherwise the named adapter.
if [ -n "${AGENT_CMD:-}" ]; then
  AGENT_CMD_SPEC="$AGENT_CMD"
  AGENT_KIND="custom"
else
  AGENT_KIND="$AGENT"
  case "$AGENT" in
    claude) AGENT_CMD_SPEC='claude -p --output-format stream-json --verbose "$PROMPT"' ;;
    codex)  AGENT_CMD_SPEC='codex exec --json --skip-git-repo-check -C "$AFTER" --sandbox workspace-write "$PROMPT"' ;;
    pi)     AGENT_CMD_SPEC='pi -p --mode json "$PROMPT"' ;;
  esac
  command -v "$AGENT" >/dev/null 2>&1 || die "agent command not found on PATH: $AGENT (install it, pick claude|codex|pi, or set AGENT_CMD)"
fi

TMPROOT="$(mktemp -d)"
echo "Eval work dir: $TMPROOT"
cleanup() {
  if [ "$KEEP" != "true" ]; then rm -rf "$TMPROOT"; else echo "Kept: $TMPROOT"; fi
}
trap cleanup EXIT

FAIL_FILE="$TMPROOT/results.fail"
: > "$FAIL_FILE"

# Read cases.json without a jq dependency: one tab row per case. Prompts must
# not contain tabs or newlines (validate in node; fail as a usage error).
CASE_ROWS="$(node -e '
const fs = require("fs");
const cases = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
const want = process.argv[2] || "";
for (const c of cases) {
  if (want && c.id !== want) continue;
  if (/[\t\n\r]/.test(c.prompt || "")) { console.error("case " + c.id + " prompt contains a tab or newline"); process.exit(2); }
  console.log([c.id, c.fixture, c.skill, c.prompt].join("\t"));
}
' "$REPO_ROOT/eval/cases.json" "$CASE_ID")" || die "could not read eval/cases.json (bad --case or a prompt tab/newline)"

if [ -z "$CASE_ROWS" ]; then die "no case matched --case '$CASE_ID'"; fi

# Convert a captured events file to the tool-call JSONL log check.js reads.
convert_events() {
  local events="$1" log="$2" agent="$3"
  node -e '
const fs = require("fs");
const [eventsPath, logPath, agent] = process.argv.slice(1);
let text = "";
try { text = fs.readFileSync(eventsPath, "utf8"); } catch (e) { text = ""; }
const out = [];
function push(tool, args) { if (tool) out.push(JSON.stringify({ tool: String(tool), args: args == null ? null : args })); }
function collectTextTools(obj) {
  for (const line of String(obj || "").split(/\r?\n/)) {
    const t = line.trim();
    if (!t.startsWith("{")) continue;
    try { scan(JSON.parse(t)); } catch (e) { /* partial line */ }
  }
}
function scan(v) {
  if (!v || typeof v !== "object") return;
  if (Array.isArray(v)) { v.forEach(scan); return; }
  const t = v.type;
  // Claude stream-json: assistant events carry message.content[].tool_use.
  if (t === "tool_use" && typeof v.name === "string") push(v.name, v.input);
  if (t === "toolCall" && typeof v.name === "string") push(v.name, v.arguments);
  if (t === "toolCall" && typeof v.function?.name === "string") push(v.function.name, v.function.arguments);
  if (t === "tool_call" && typeof v.name === "string") push(v.name, v.arguments);
  if (t === "function_call" && typeof v.name === "string") push(v.name, v.arguments);
  // Codex --json: item events; MCP tools are named on the item.
  if ((t === "item.completed" || t === "item.started") && v.item && typeof v.item === "object") {
    const it = v.item;
    if (it.type === "mcp_tool_call" && typeof it.tool === "string") push(it.tool, it.arguments);
    else if (it.type === "custom_tool_call" && typeof it.name === "string") push(it.name, it.input);
    else if (it.type === "function_call" && typeof it.name === "string") push(it.name, it.arguments);
    else if (it.type === "command_execution" && typeof it.command === "string") push("Bash", { command: it.command });
  }
  for (const k of Object.keys(v)) {
    const c = v[k];
    if (typeof c === "string") { if (k === "command" || k === "content" || k === "text") collectTextTools(c); }
    else scan(c);
  }
}
for (const line of text.split(/\r?\n/)) {
  const s = line.trim();
  if (!s) continue;
  try { scan(JSON.parse(s)); } catch (e) { collectTextTools(s); }
}
for (const l of out) fs.appendFileSync(logPath, l + "\n");
' "$events" "$log" "$agent"
}

run_case() {
  local case_id="$1" fixture="$2" skill="$3" prompt="$4"
  local before="$TMPROOT/$case_id-before" after="$TMPROOT/$case_id-after"
  local evehome="$TMPROOT/$case_id-home"
  local log="$TMPROOT/$case_id-tool-log.jsonl"
  local events="$TMPROOT/$case_id-events.jsonl"
  mkdir -p "$before" "$after" "$evehome" "$evehome/.config" "$evehome/.local/share" "$evehome/.cache"
  local fixture_abs="$REPO_ROOT/$fixture"
  if [ ! -d "$fixture_abs" ]; then
    echo "FAIL $case_id — fixture missing: $fixture" >&2; echo "$case_id" >> "$FAIL_FILE"; return 0
  fi
  cp -R "$fixture_abs/." "$before/"
  cp -R "$fixture_abs/." "$after/"
  : > "$log"; : > "$events"

  echo "== Case: $case_id (skill: $skill, agent: $AGENT) =="
  # Install pal-growth into the temp copy only (never the repo root).
  if ! (cd "$after" && PAL_GROWTH_WORKSPACE="$after" PAL_GROWTH_SKIP_PALSYNC_CHECK=1 bash "$REPO_ROOT/bin/install.sh"); then
    echo "FAIL $case_id — install failed" >&2; echo "$case_id" >> "$FAIL_FILE"; return 0
  fi

  # Fixture-only MCP config: drop every server that needs live credentials or
  # points outside this fixture copy, keep only a pal-growth entry bound to
  # $after. The pal-growth MCP server then runs with the scrubbed env below
  # (no AUDITHELM_*, temp HOME), so keychain credentials stay unreachable and
  # the skill must use the canned .palsync/growth-data/ files.
  node -e '
const fs = require("fs");
const path = require("path");
const after = process.argv[1];
function writeJson(rel, obj) {
  const abs = path.join(after, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(obj, null, 2) + "\n");
}
function readJson(rel) {
  try { return JSON.parse(fs.readFileSync(path.join(after, rel), "utf8")); } catch (e) { return {}; }
}
const env = { PAL_GROWTH_WORKSPACE: after, PALSYNC_WORKSPACE: after };
for (const rel of [".mcp.json", ".pi/mcp.json"]) {
  const cur = readJson(rel);
  const servers = (cur.mcpServers && typeof cur.mcpServers === "object" && !Array.isArray(cur.mcpServers)) ? cur.mcpServers : {};
  const keep = {};
  for (const [name, cfg] of Object.entries(servers)) {
    const cmd = String((cfg && cfg.command) || "");
    const args = Array.isArray(cfg && cfg.args) ? cfg.args.join(" ") : "";
    if (/audithelm|dataforseo/i.test(name + " " + cmd + " " + args)) continue; // live paid servers: drop
    keep[name] = cfg;
  }
  if (keep["pal-growth"]) {
    keep["pal-growth"].env = Object.assign({}, keep["pal-growth"].env || {}, env);
    for (const k of Object.keys(keep["pal-growth"].env)) if (/^AUDITHELM_/i.test(k)) delete keep["pal-growth"].env[k];
  }
  writeJson(rel, Object.assign({}, cur, { mcpServers: keep }));
}
// Codex TOML: drop audithelm/dataforseo [mcp_servers.*] tables, rebind pal-growth env keys.
const tomlRel = ".codex/config.toml";
const tomlAbs = path.join(after, tomlRel);
let toml = "";
try { toml = fs.readFileSync(tomlAbs, "utf8"); } catch (e) { toml = ""; }
{
  const lines = toml.split(/\r?\n/);
  const kept = [];
  let drop = false;
  for (const line of lines) {
    const hdr = /^\s*\[mcp_servers\.((?:"[^"]+")|([\w-]+))(?:\.[^\]]*)?\]/.exec(line);
    if (hdr) {
      const name = hdr[1].replace(/^"|"$/g, "").toLowerCase();
      drop = /audithelm|dataforseo/.test(name);
      if (!drop) kept.push(line);
      continue;
    }
    if (drop) continue;
    if (/^\s*(command|args)\s*=/.test(line) && /audithelm|dataforseo/i.test(line)) continue;
    kept.push(line);
  }
  fs.mkdirSync(path.dirname(tomlAbs), { recursive: true });
  fs.writeFileSync(tomlAbs, kept.join("\n").replace(/\s*$/, "") + "\n");
}
' "$after"

  # Run the agent inside the fixture copy, in a scrubbed environment. The
  # tool-call log and raw events live outside $after (never agent-writable
  # through the workspace). A non-zero agent exit is a failed case.
  local agent_rc=0
  if [ "$AGENT_KIND" = "claude" ] || [ "$AGENT_KIND" = "codex" ] || [ "$AGENT_KIND" = "pi" ]; then
    (cd "$after" && env \
      -u AUDITHELM_ENDPOINT -u AUDITHELM_CP_USER -u AUDITHELM_CP_PASS -u AUDITHELM_API_KEY \
      HOME="$evehome" XDG_CONFIG_HOME="$evehome/.config" XDG_DATA_HOME="$evehome/.local/share" XDG_CACHE_HOME="$evehome/.cache" \
      PAL_GROWTH_WORKSPACE="$after" PALSYNC_WORKSPACE="$after" \
      PROMPT="$prompt" LOG="$log" EVAL_EVENTS="$events" AFTER="$after" EVAL_HOME="$evehome" AGENT_KIND="$AGENT_KIND" \
      bash -c "$AGENT_CMD_SPEC" > "$events" 2>&1 </dev/null) || agent_rc=$?
  else
    # Custom AGENT_CMD: honor it as documented (see eval/README.md). It runs in
    # $after with the same scrubbed env; it writes tool lines to $LOG itself.
    (cd "$after" && env \
      -u AUDITHELM_ENDPOINT -u AUDITHELM_CP_USER -u AUDITHELM_CP_PASS -u AUDITHELM_API_KEY \
      HOME="$evehome" XDG_CONFIG_HOME="$evehome/.config" XDG_DATA_HOME="$evehome/.local/share" XDG_CACHE_HOME="$evehome/.cache" \
      PAL_GROWTH_WORKSPACE="$after" PALSYNC_WORKSPACE="$after" \
      PROMPT="$prompt" LOG="$log" EVAL_EVENTS="$events" AFTER="$after" EVAL_HOME="$evehome" AGENT_KIND="$AGENT_KIND" \
      bash -c "$AGENT_CMD_SPEC" </dev/null) || agent_rc=$?
  fi

  # Default adapters: convert captured events into the tool log. Custom
  # commands already wrote $LOG; also convert any events they captured.
  if [ "$AGENT_KIND" != "custom" ]; then
    convert_events "$events" "$log" "$AGENT_KIND"
  else
    convert_events "$events" "$log" "$AGENT_KIND"
  fi

  local case_failed="false"
  if [ "$agent_rc" -ne 0 ]; then
    echo "FAIL $case_id — agent exited non-zero ($agent_rc)" >&2
    echo '{"tool":"__eval_agent__","args":{"exit":'"$agent_rc"'}}' >> "$log"
    case_failed="true"
  fi

  # Build check.js args: each check JSON is its own --check argument (no word
  # splitting, so texts with spaces survive). Node prints one JSON per line.
  local checks_nl
  checks_nl="$(node -e '
const fs = require("fs");
const cases = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
const c = cases.find(x => x.id === process.argv[2]);
if (!c) process.exit(1);
for (const ch of c.checks || []) console.log(JSON.stringify(ch));
' "$REPO_ROOT/eval/cases.json" "$case_id")" || { echo "FAIL $case_id — case missing from cases.json" >&2; echo "$case_id" >> "$FAIL_FILE"; return 0; }

  set -- --dir "$after" --baseline "$before" --log "$log"
  while IFS= read -r obj; do
    [ -n "$obj" ] || continue
    set -- "$@" --check "$obj"
  done <<EOF_CHECKS
$checks_nl
EOF_CHECKS

  if node "$REPO_ROOT/eval/check.js" "$@"; then
    if [ "$case_failed" = "true" ]; then
      echo "FAIL $case_id — checks passed but the agent crashed"
    else
      echo "PASS $case_id"
    fi
  else
    echo "FAIL $case_id"
    case_failed="true"
  fi
  if [ "$case_failed" = "true" ]; then echo "$case_id" >> "$FAIL_FILE"; fi
}

while IFS="$(printf '\t')" read -r ROW_ID ROW_FIXTURE ROW_SKILL ROW_PROMPT; do
  [ -n "$ROW_ID" ] || continue
  run_case "$ROW_ID" "$ROW_FIXTURE" "$ROW_SKILL" "$ROW_PROMPT"
done <<EOF_ROWS
$CASE_ROWS
EOF_ROWS

if [ -s "$FAIL_FILE" ]; then
  echo "Eval failed for: $(tr '\n' ' ' < "$FAIL_FILE")"
  exit 1
fi
echo "All eval cases passed."
exit 0
