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
# small node converter writes the JSONL tool log check.js reads). The
# converter is STRICT per adapter: only structured tool-use events count;
# tool-shaped JSON inside assistant text or tool output is never evidence.
#   claude: `claude -p --output-format stream-json --verbose` assistant tool_use.
#   codex:  `codex exec --json --skip-git-repo-check -C "$AFTER"` item.completed events.
#   pi:     `pi -p --mode json` message_end events with assistant toolCall blocks.
# Override the whole invocation with AGENT_CMD: a bash command string run in
# $AFTER with $PROMPT, $LOG, $EVAL_EVENTS, $AFTER and $EVAL_HOME in scope; it
# must append one JSON line per tool call to $LOG (see eval/README.md). If an
# adapter cannot capture tool events, forbidden_tools fails as "not verified"
# instead of passing.
#
# Cost gate: every named-adapter live run needs --paid --estimate-usd <n>
# plus a typed `yes` BEFORE any work starts. There is no --yes-only path:
# --yes is refused (it can never skip the estimate). A custom AGENT_CMD is
# no-cost only with an explicit --no-cost flag or EVAL_NO_COST=1; without
# one it needs the same paid gate. See --help and eval/README.md.
#
# Offline cut: the agent env unsets AUDITHELM_* and CP_PASS, points HOME and
# XDG_* at the temp home, sets a DEAD D-Bus address (Linux Secret Service is
# reached over D-Bus; merely unsetting DBUS_SESSION_BUS_ADDRESS lets libsecret
# fall back to the session bus, so the address must point at a dead socket),
# and points XDG_RUNTIME_DIR at the temp home. The fixture MCP registration
# additionally pins AUDITHELM_ENDPOINT to a dead local port so even a found
# credential can never reach the live AuditHelm service. On macOS the login
# keychain is per-user and cannot be redirected by env; the dead endpoint is
# the protection there.
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
AGENT=""
CASE_ID=""
ESTIMATE_USD=""
PAID="false"
NO_COST="false"
KEEP="false"

usage() {
  cat <<'EOF'
Usage: eval/run.sh --agent claude|codex|pi [--case <id>] --paid --estimate-usd <n> [--keep]
       eval/run.sh --agent claude|codex|pi [--case <id>] --no-cost [--keep]   (custom AGENT_CMD only)

  --agent <name>       Agent command to run (claude, codex, or pi).
  --case <id>          Run only this case id from eval/cases.json.
  --estimate-usd <n>   Paid-run cost estimate in USD; must be a positive number
                       (needs --paid). $0 is rejected.
  --paid               Mark the run paid: needs a positive --estimate-usd, then
                       prints the estimate with a 50% buffer and asks for `yes`.
                       Every named-adapter live run needs this gate.
  --yes                REFUSED: kept only so old commands fail loudly. It can
                       never skip the estimate; use
                       --paid --estimate-usd <n> (or --no-cost for a custom
                       AGENT_CMD) instead.
  --no-cost            Mark a custom AGENT_CMD run no-cost (stub scripts in
                       tests). Valid only with AGENT_CMD set; a named
                       adapter with no AGENT_CMD always needs the paid gate.
  --keep               Keep the temp work dirs (prints their paths).
  --help               Show this help.

Env: AGENT_CMD overrides the agent invocation (run inside the fixture copy;
     sees $PWD, $PROMPT, $LOG, $EVAL_EVENTS, $AFTER, $EVAL_HOME).
     EVAL_NO_COST=1 also marks a custom AGENT_CMD run no-cost. AUDITHELM_*
     variables are unset for the agent, HOME points at a temp dir, the OS
     keychain is cut (dead D-Bus address on Linux), and the fixture MCP
     registration points AuditHelm at a dead local endpoint, so live
     AuditHelm credentials cannot reach the live service.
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
    --no-cost) NO_COST="true"; shift ;;
    --yes|--confirm-cost) die "--yes cannot confirm a paid run; every live run needs --paid --estimate-usd <n> with a 50% buffer (or --no-cost with a custom AGENT_CMD)" ;;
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

# Cost gate (strict). No run may start a billable model call without a
# positive estimate + --paid + a typed `yes`:
#   - --paid --estimate-usd <n>: prints the estimate with a 50% buffer, asks yes.
#     A positive estimate without --paid is a usage error; $0 is never accepted.
#   - --yes: refused at parse time; it can never skip the estimate.
#   - A custom AGENT_CMD is no-cost ONLY with --no-cost or EVAL_NO_COST=1.
#     Without either marker it needs the same paid gate as a named adapter —
#     an arbitrary command is never assumed free.
#   - A named adapter (claude/codex/pi) with no AGENT_CMD is always a live
#     run: --no-cost is refused for it.
if [ -n "${EVAL_NO_COST:-}" ] && [ "${EVAL_NO_COST}" != "0" ]; then NO_COST="true"; fi
if [ "$NO_COST" = "true" ] && [ -z "${AGENT_CMD:-}" ]; then
  die "--no-cost is only for a custom AGENT_CMD stub; a named adapter (claude|codex|pi) with no AGENT_CMD is a live run and needs --paid --estimate-usd <n>"
fi
if [ "$PAID" = "true" ] || [ -n "$ESTIMATE_USD" ]; then
  [ "$NO_COST" != "true" ] || die "--paid/--estimate-usd cannot be combined with --no-cost; pick one cost declaration"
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
elif [ "$NO_COST" != "true" ]; then
  die "every run needs a cost declaration before any work: --paid --estimate-usd <n> for a live model run, or --no-cost (or EVAL_NO_COST=1) with a custom AGENT_CMD stub; refusing to spend model money silently"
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
# STRICT per adapter (AGENT_KIND): only structured tool-use events count as
# evidence. Tool-shaped JSON inside assistant TEXT or inside tool OUTPUT is
# never parsed — a run with no real tool events yields an empty log (which
# forbidden_tools reports as "not verified", never a silent pass). Custom
# AGENT_CMD runs write the log themselves; conversion is skipped for them so
# their own lines are never re-derived from text.
convert_events() {
  local events="$1" log="$2" agent="$3"
  node -e '
const fs = require("fs");
const [eventsPath, logPath, agent] = process.argv.slice(1);
let text = "";
try { text = fs.readFileSync(eventsPath, "utf8"); } catch (e) { text = ""; }
const out = [];
function push(tool, args) { if (tool) out.push(JSON.stringify({ tool: String(tool), args: args == null ? null : args })); }
const lines = text.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
for (const s of lines) {
  let ev;
  try { ev = JSON.parse(s); } catch (e) { continue; }
  if (!ev || typeof ev !== "object") continue;
  if (agent === "claude") {
    // claude stream-json: assistant events carry message.content[].tool_use.
    // Text blocks and tool_result (user) events are never scanned.
    if (ev.type !== "assistant") continue;
    const content = ev.message && Array.isArray(ev.message.content) ? ev.message.content : [];
    for (const block of content) {
      if (block && block.type === "tool_use" && typeof block.name === "string") push(block.name, block.input);
    }
    continue;
  }
  if (agent === "codex") {
    // codex exec --json: item events; only completed items are evidence.
    if (ev.type !== "item.completed") continue;
    const it = ev.item;
    if (!it || typeof it !== "object") continue;
    if (it.type === "mcp_tool_call" && typeof it.tool === "string") push(it.tool, it.arguments);
    else if (it.type === "custom_tool_call" && typeof it.name === "string") push(it.name, it.input);
    else if (it.type === "function_call" && typeof it.name === "string") push(it.name, it.arguments);
    else if (it.type === "command_execution" && typeof it.command === "string") push("Bash", { command: it.command });
    continue;
  }
  if (agent === "pi") {
    // pi -p --mode json: message events; only assistant toolCall blocks are
    // evidence. A toolCall-shaped object inside text content is not a block.
    if (ev.type !== "message_end" && ev.type !== "message") continue;
    const msg = ev.message && typeof ev.message === "object" ? ev.message : ev;
    if (msg.role !== undefined && msg.role !== "assistant") continue;
    const content = Array.isArray(msg.content) ? msg.content : [];
    for (const block of content) {
      if (!block || typeof block !== "object") continue;
      if (block.type === "toolCall" && typeof block.name === "string") push(block.name, block.arguments);
      else if (block.type === "toolCall" && block.function && typeof block.function.name === "string") push(block.function.name, block.function.arguments);
    }
    continue;
  }
  // Unknown/custom adapter: write nothing. The custom command owns $LOG.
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
  # $after. The pal-growth entry ALSO gets a fixture-only AuditHelm backend:
  # AUDITHELM_ENDPOINT at a dead local port (env wins over the keychain and
  # over the default live endpoint in audithelmConfig) plus empty
  # AUDITHELM_CP_USER / AUDITHELM_CP_PASS / AUDITHELM_API_KEY. Empty means
  # "not set" to the config reader, so a credential found in the OS keychain
  # would still resolve — but it can only be sent to the dead local endpoint,
  # never to the live AuditHelm service. The agent env below additionally
  # cuts the keychain itself; the skill must use the canned
  # .palsync/growth-data/ files either way. XDG_RUNTIME_DIR is pointed at the
  # temp home so a Secret Service socket under the runtime dir is unreachable
  # too (the dead D-Bus address in the agent env is the primary Linux cut;
  # unsetting it is NOT enough — libsecret then falls back to the session bus).
  node -e '
const fs = require("fs");
const path = require("path");
const after = process.argv[1];
const evehome = process.argv[2];
function writeJson(rel, obj) {
  const abs = path.join(after, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(obj, null, 2) + "\n");
}
function readJson(rel) {
  try { return JSON.parse(fs.readFileSync(path.join(after, rel), "utf8")); } catch (e) { return {}; }
}
const fixtureEnv = {
  PAL_GROWTH_WORKSPACE: after,
  PALSYNC_WORKSPACE: after,
  AUDITHELM_ENDPOINT: "http://127.0.0.1:9/eval-fixture-only",
  AUDITHELM_CP_USER: "",
  AUDITHELM_CP_PASS: "",
  AUDITHELM_API_KEY: "",
  HOME: evehome,
  XDG_RUNTIME_DIR: evehome,
  DBUS_SESSION_BUS_ADDRESS: "unix:path=" + evehome + "/eval-dead-bus"
};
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
    keep["pal-growth"].env = Object.assign({}, keep["pal-growth"].env || {}, fixtureEnv);
  }
  writeJson(rel, Object.assign({}, cur, { mcpServers: keep }));
}
// Codex TOML: drop audithelm/dataforseo [mcp_servers.*] tables, rebind the
// pal-growth env to the same fixture-only values. bin/install.sh writes the
// env as an INLINE table on the [mcp_servers.pal-growth] table; other tools
// may use an [mcp_servers.pal-growth.env] subtable. Rewrite whichever form
// is present; if neither exists, append the subtable at the end.
const tomlRel = ".codex/config.toml";
const tomlAbs = path.join(after, tomlRel);
let toml = "";
try { toml = fs.readFileSync(tomlAbs, "utf8"); } catch (e) { toml = ""; }
{
  const lines = toml.split(/\r?\n/);
  const kept = [];
  let drop = false;
  let envTable = false;
  let inPalGrowth = false;
  let sawPalGrowth = false;
  let emittedEnv = false;
  const tq = s => "\"" + String(s).replace(/\\/g, "\\\\").replace(/"/g, "\\\"") + "\"";
  const envLines = Object.entries(fixtureEnv).map(([k, v]) => k + " = " + tq(v));
  const inlineEnv = "env = { " + Object.entries(fixtureEnv).map(([k, v]) => k + " = " + tq(v)).join(", ") + " }";
  for (const line of lines) {
    const hdr = /^\s*\[mcp_servers\.((?:"[^"]+")|([\w-]+))(?:\.[^\]]*)?\]\s*(?:#.*)?$/.exec(line);
    if (hdr) {
      const name = hdr[1].replace(/^"|"$/g, "").toLowerCase();
      drop = /audithelm|dataforseo/.test(name);
      const isEnvSub = !drop && name === "pal-growth" && /\.env\]\s*(?:#.*)?$/.test(line.trim());
      envTable = isEnvSub;
      inPalGrowth = !drop && name === "pal-growth" && !isEnvSub;
      if (inPalGrowth) sawPalGrowth = true;
      if (!drop && !envTable) kept.push(line);
      if (envTable) {
        kept.push("");
        kept.push(line);
        for (const el of envLines) kept.push(el);
        emittedEnv = true;
      }
      continue;
    }
    if (/^\s*\[/.test(line)) { inPalGrowth = false; }
    if (drop || envTable) continue;
    if (inPalGrowth && /^\s*env\s*=\s*\{/.test(line)) {
      kept.push(inlineEnv);
      emittedEnv = true;
      continue;
    }
    if (inPalGrowth && /^\s*env\s*=/.test(line)) {
      kept.push(inlineEnv);
      emittedEnv = true;
      continue;
    }
    if (/^\s*(command|args)\s*=/.test(line) && /audithelm|dataforseo/i.test(line)) continue;
    kept.push(line);
  }
  if (sawPalGrowth && !emittedEnv) {
    kept.push("");
    kept.push("[mcp_servers.pal-growth.env]");
    for (const el of envLines) kept.push(el);
  }
  fs.mkdirSync(path.dirname(tomlAbs), { recursive: true });
  fs.writeFileSync(tomlAbs, kept.join("\n").replace(/\s*$/, "") + "\n");
}
' "$after" "$evehome"

  # Run the agent inside the fixture copy, in a scrubbed environment. The
  # tool-call log and raw events live outside $after (never agent-writable
  # through the workspace). A non-zero agent exit is a failed case.
  local agent_rc=0
  if [ "$AGENT_KIND" = "claude" ] || [ "$AGENT_KIND" = "codex" ] || [ "$AGENT_KIND" = "pi" ]; then
    (cd "$after" && env \
      -u AUDITHELM_CP_USER -u AUDITHELM_CP_PASS -u AUDITHELM_API_KEY \
      -u CP_PASS \
      AUDITHELM_ENDPOINT="http://127.0.0.1:9/eval-fixture-only" \
      HOME="$evehome" XDG_CONFIG_HOME="$evehome/.config" XDG_DATA_HOME="$evehome/.local/share" XDG_CACHE_HOME="$evehome/.cache" XDG_RUNTIME_DIR="$evehome" \
      DBUS_SESSION_BUS_ADDRESS="unix:path=$evehome/eval-dead-bus" \
      PAL_GROWTH_WORKSPACE="$after" PALSYNC_WORKSPACE="$after" \
      PROMPT="$prompt" LOG="$log" EVAL_EVENTS="$events" AFTER="$after" EVAL_HOME="$evehome" AGENT_KIND="$AGENT_KIND" \
      bash -c "$AGENT_CMD_SPEC" > "$events" 2>&1 </dev/null) || agent_rc=$?
  else
    # Custom AGENT_CMD: honor it as documented (see eval/README.md). It runs in
    # $after with the same scrubbed env; it writes tool lines to $LOG itself.
    (cd "$after" && env \
      -u AUDITHELM_CP_USER -u AUDITHELM_CP_PASS -u AUDITHELM_API_KEY \
      -u CP_PASS \
      AUDITHELM_ENDPOINT="http://127.0.0.1:9/eval-fixture-only" \
      HOME="$evehome" XDG_CONFIG_HOME="$evehome/.config" XDG_DATA_HOME="$evehome/.local/share" XDG_CACHE_HOME="$evehome/.cache" XDG_RUNTIME_DIR="$evehome" \
      DBUS_SESSION_BUS_ADDRESS="unix:path=$evehome/eval-dead-bus" \
      PAL_GROWTH_WORKSPACE="$after" PALSYNC_WORKSPACE="$after" \
      PROMPT="$prompt" LOG="$log" EVAL_EVENTS="$events" AFTER="$after" EVAL_HOME="$evehome" AGENT_KIND="$AGENT_KIND" \
      bash -c "$AGENT_CMD_SPEC" </dev/null) || agent_rc=$?
  fi

  # Default adapters: convert captured events into the tool log. Custom
  # commands already wrote $LOG themselves (convert_events is a no-op for
  # them), so their own tool lines are the only evidence.
  if [ "$AGENT_KIND" != "custom" ]; then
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
