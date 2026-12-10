#!/usr/bin/env bash
set -euo pipefail

# Resolve pal-growth repo root (follows symlinks; overridable via PAL_GROWTH_DIR)
SOURCE="${BASH_SOURCE[0]}"
while [ -L "$SOURCE" ]; do
  DIR="$(cd -P "$(dirname "$SOURCE")" && pwd)"
  SOURCE="$(readlink "$SOURCE")"
  [[ "$SOURCE" != /* ]] && SOURCE="$DIR/$SOURCE"
done
SCRIPT_DIR="$(cd -P "$(dirname "$SOURCE")" && pwd)"

GROWTH_REPO="${PAL_GROWTH_DIR:-$(cd -P "$SCRIPT_DIR/.." && pwd)}"
PROVIDERS="${PAL_GROWTH_PROVIDERS:-claude,codex,pi}"

if [ ! -d "$GROWTH_REPO/skills" ] || [ ! -d "$GROWTH_REPO/templates" ]; then
  echo "Error: pal-growth skills/ or templates/ directory not found in '$GROWTH_REPO'." >&2
  echo "Set PAL_GROWTH_DIR to your pal-growth checkout path and retry." >&2
  exit 1
fi

if [ ! -f "$GROWTH_REPO/templates/CLAUDE.growth.md" ]; then
  echo "Error: missing '$GROWTH_REPO/templates/CLAUDE.growth.md'." >&2
  exit 1
fi

# Prune live/generate/craft/native/ios/android references from impeccable
prune_impeccable() {
  local imp_dir="$1"
  [ -d "$imp_dir" ] || return 0

  local ref_dir
  for ref_dir in "$imp_dir/reference" "$imp_dir/references"; do
    if [ -d "$ref_dir" ]; then
      find "$ref_dir" -maxdepth 1 -type f \
        \( -name 'live*.md' -o -name 'generate*.md' -o -name 'craft*.md' -o -name '*native*.md' -o -name 'ios.md' -o -name 'android.md' \) \
        -exec rm -f {} +
    fi
  done

  local routing_file
  for routing_file in "$imp_dir/reference/routing.md" "$imp_dir/references/routing.md" "$imp_dir/routing.md"; do
    if [ -f "$routing_file" ]; then
      local tmp_routing="${routing_file}.tmp.$$"
      perl -ne 'print unless /\b(?:live|generate|craft)\b/i' "$routing_file" > "$tmp_routing"
      mv "$tmp_routing" "$routing_file"
    fi
  done
}

# Design-only profile: install the trimmed impeccable design skills and stop.
# No SEO skills, MCP registration, templates, or CLAUDE.md block.
PROFILE="${PAL_GROWTH_PROFILE:-full}"
case "$PROFILE" in
  full) ;;
  design)
    echo "==> Profile: design (impeccable only)"
    echo "==> Providers: $PROVIDERS"
    npx --yes impeccable install \
      --scope=project \
      --providers="$PROVIDERS" \
      --yes \
      --force </dev/null
    for imp_dir in .claude/skills/impeccable .agents/skills/impeccable .pi/skills/impeccable; do
      prune_impeccable "$imp_dir"
    done
    echo "==> Done. Design skills installed."
    exit 0
    ;;
  *)
    echo "Error: PAL_GROWTH_PROFILE must be 'full' or 'design' (got '$PROFILE')." >&2
    exit 1
    ;;
esac

# Refuse to install beside a palsync that still ships the same-named SEO skills: palsync's
# launcher overwrites and prunes its bundled skills on relaunch, so the two installs would
# fight over them. Resolve the palsync package root from its launcher, then fall back to the
# global npm root.
PALSYNC_BIN="$(command -v palsync 2>/dev/null || true)"
PALSYNC_ROOT=""
if [ -n "$PALSYNC_BIN" ]; then
  PALSYNC_REAL="$PALSYNC_BIN"
  while [ -L "$PALSYNC_REAL" ]; do
    PALSYNC_LINK_DIR="$(cd -P "$(dirname "$PALSYNC_REAL")" && pwd)"
    PALSYNC_REAL="$(readlink "$PALSYNC_REAL")"
    [[ "$PALSYNC_REAL" != /* ]] && PALSYNC_REAL="$PALSYNC_LINK_DIR/$PALSYNC_REAL"
  done
  PALSYNC_ROOT="$(cd -P "$(dirname "$PALSYNC_REAL")/.." && pwd)"
fi
if [ "${PAL_GROWTH_SKIP_PALSYNC_CHECK:-}" != "1" ]; then
  if [ -z "$PALSYNC_ROOT" ] || [ ! -d "$PALSYNC_ROOT/bundled-context/skills/seo-fix" ]; then
    NPM_GLOBAL_ROOT="$(npm root -g 2>/dev/null || true)"
    if [ -n "$NPM_GLOBAL_ROOT" ] && [ -d "$NPM_GLOBAL_ROOT/palsync/bundled-context/skills/seo-fix" ]; then
      PALSYNC_ROOT="$NPM_GLOBAL_ROOT/palsync"
    fi
  fi
  if [ -n "$PALSYNC_ROOT" ] && [ -d "$PALSYNC_ROOT/bundled-context/skills/seo-fix" ]; then
    echo "Error: palsync still ships the SEO skills; update palsync to a build without them before installing pal-growth." >&2
    echo "Set PAL_GROWTH_SKIP_PALSYNC_CHECK=1 to install anyway (skills with the same names will collide)." >&2
    exit 1
  fi
fi

# The MCP configs point at this checkout, so it must stay installed and carry its runtime
# dependencies. A fresh clone has no node_modules: install them here, once.
if [ ! -d "$GROWTH_REPO/node_modules" ]; then
  echo "==> Installing pal-growth dependencies (npm install --omit=dev)..."
  ( cd "$GROWTH_REPO" && npm install --omit=dev --no-audit --no-fund )
fi

echo "==> Installing pal-growth from: $GROWTH_REPO"
echo "==> Providers: $PROVIDERS"

if [ ! -d .git ]; then
  echo "WARNING: this workspace is not a git repository. Changes from this install cannot be rolled back." >&2
  echo "WARNING: to keep a restore point, first run: git init && git add -A && git commit -m baseline" >&2
fi

# 1. Install or update impeccable (project-scoped)
echo "==> Installing/updating impeccable (scope: project)..."
npx --yes impeccable install \
  --scope=project \
  --providers="$PROVIDERS" \
  --yes \
  --force </dev/null

echo "==> Pruning unsupported impeccable references (live, generate, craft, native, ios, android)..."
for imp_dir in .claude/skills/impeccable .agents/skills/impeccable .pi/skills/impeccable; do
  prune_impeccable "$imp_dir"
done

# 3. Cherry-pick the 10 allowed coreyhaines31/marketingskills skills
# Excluded intentionally: ab-testing, conversion-tracking (analytics rule),
# and ai-seo, seo-audit, schema, programmatic-seo (overlap palsync).
MARKETINGSKILLS=(
  product-marketing
  cro
  copywriting
  copy-editing
  competitor-profiling
  competitors
  content-strategy
  link-building
  directory-submissions
  free-tools
)

SKILL_AGENTS=()
IFS=',' read -r -a RAW_PROVIDERS <<< "$PROVIDERS"
for p in "${RAW_PROVIDERS[@]}"; do
  p="${p#"${p%%[![:space:]]*}"}"
  p="${p%"${p##*[![:space:]]}"}"
  case "$p" in
    "") ;;
    claude) SKILL_AGENTS+=("claude-code") ;;
    gemini) SKILL_AGENTS+=("gemini-cli") ;;
    copilot) SKILL_AGENTS+=("github-copilot") ;;
    *) SKILL_AGENTS+=("$p") ;;
  esac
done

echo "==> Installing 10 cherry-picked coreyhaines31/marketingskills skills..."
if [ "${#SKILL_AGENTS[@]}" -gt 0 ]; then
  npx --yes skills add coreyhaines31/marketingskills \
    --skill "${MARKETINGSKILLS[@]}" \
    -a "${SKILL_AGENTS[@]}" \
    -y </dev/null
else
  npx --yes skills add coreyhaines31/marketingskills \
    --skill "${MARKETINGSKILLS[@]}" \
    -y </dev/null
fi

# 3b. Prune GA4, analytics/tracking setup, ab-testing, and conversion-tracking references
prune_marketingskill() {
  local skill_dir="$1"
  [ -d "$skill_dir" ] || return 0

  find "$skill_dir" -type f \
    \( -iname '*analytics*' -o -iname '*ga4*' -o -iname '*ab-testing*' -o -iname '*conversion-tracking*' -o -iname '*tracking-setup*' \) \
    -exec rm -f {} +

  local f tmp_file
  while IFS= read -r -d '' f; do
    tmp_file="${f}.tmp.$$"
    perl -0777 -pe '
      s/ For running the test, see ab-testing\.//gi;
      s/;\s*use \*\*ab-testing\*\*[^|\n]*//gi;
      s/\s*\(see \*\*(?:ab-testing|conversion-tracking|analytics-tracking|analytics)\*\*\)//gi;
      s/^[^\n]*(?:ab-testing|conversion-tracking|analytics-tracking|\*\*analytics\*\*|\bGA4\b|Google Analytics|Google Tag Manager|Analytics, by referring domain|GeoTracker|llmrefs)[^\n]*\n?//gmi;
    ' "$f" > "$tmp_file"
    mv "$tmp_file" "$f"
  done < <(find "$skill_dir" -type f -name '*.md' -print0)

  # JSON files are eval fixtures; delete any that names a banned tool instead of a partial edit.
  while IFS= read -r -d '' f; do
    if grep -qiE 'ab-testing|conversion-tracking|analytics-tracking|GA4|Google Analytics|GeoTracker|llmrefs' "$f"; then
      rm -f "$f"
    fi
  done < <(find "$skill_dir" -type f -name '*.json' -print0)
}

echo "==> Pruning analytics, GA4, ab-testing, and conversion-tracking references from marketingskills..."
PRUNE_ROOTS=(.agents/skills)
for p in "${RAW_PROVIDERS[@]}"; do
  p="${p#"${p%%[![:space:]]*}"}"
  p="${p%"${p##*[![:space:]]}"}"
  case "$p" in
    claude) PRUNE_ROOTS+=(.claude/skills) ;;
    pi) PRUNE_ROOTS+=(.pi/skills) ;;
    opencode) PRUNE_ROOTS+=(.opencode/skills) ;;
    gemini) PRUNE_ROOTS+=(.gemini/skills) ;;
    cursor) PRUNE_ROOTS+=(.cursor/skills) ;;
    copilot) PRUNE_ROOTS+=(.github/skills) ;;
  esac
done
for skill in "${MARKETINGSKILLS[@]}"; do
  [ -f ".agents/skills/$skill/SKILL.md" ] || echo "Warning: marketingskills skill '$skill' was not installed (missing upstream?); skipped." >&2
done
for skill_root in "${PRUNE_ROOTS[@]}"; do
  [ -d "$skill_root" ] || continue
  for skill in "${MARKETINGSKILLS[@]}"; do
    if [ -d "$skill_root/$skill" ] && [ ! -L "$skill_root/$skill" ]; then
      prune_marketingskill "$skill_root/$skill"
    fi
  done
done

# 4. Install custom pal-growth skills (.agents/skills + .claude/skills symlinks) and proposals/
echo "==> Installing custom pal-growth skills and proposals/..."
mkdir -p .agents/skills .claude/skills proposals
for skill in seo-direction growth-propose growth-execute growth-init growth-measure growth-export growth-report; do
  if [ ! -f "$GROWTH_REPO/skills/$skill/SKILL.md" ]; then
    echo "Error: missing '$GROWTH_REPO/skills/$skill/SKILL.md'." >&2
    exit 1
  fi
  rm -rf ".agents/skills/$skill"
  cp -R "$GROWTH_REPO/skills/$skill" ".agents/skills/$skill"
  rm -rf ".claude/skills/$skill"
  ln -s "../../.agents/skills/$skill" ".claude/skills/$skill"
done

# 4b. Install the SEO/AuditHelm skills shipped with pal-growth (moved out of palsync)
echo "==> Installing pal-growth SEO/AuditHelm skills..."
for skill in audithelm-init palbuilder-seo seo-autofix seo-fix seo-geo seo-migrate seo-verify; do
  if [ ! -f "$GROWTH_REPO/skills/$skill/SKILL.md" ]; then
    echo "Error: missing '$GROWTH_REPO/skills/$skill/SKILL.md'." >&2
    exit 1
  fi
  rm -rf ".agents/skills/$skill"
  cp -R "$GROWTH_REPO/skills/$skill" ".agents/skills/$skill"
  rm -rf ".claude/skills/$skill"
  ln -s "../../.agents/skills/$skill" ".claude/skills/$skill"
done

# 4b-retired. seo-triage and seo-striking merged into growth-propose (spec 51): remove any
# pal-growth-installed copies from earlier installs. Only the pal-growth install shape is
# removed: a real .agents/skills/<name> dir plus a .claude/skills/<name> symlink pointing at
# it. A palsync-owned copy (real dirs under both roots, no such symlink) is never touched.
for skill in seo-triage seo-striking; do
  if [ -d ".agents/skills/$skill" ] && [ ! -L ".agents/skills/$skill" ] && [ -L ".claude/skills/$skill" ]; then
    case "$(readlink ".claude/skills/$skill")" in
      ../../.agents/skills/"$skill"|../.agents/skills/"$skill"|./.agents/skills/"$skill")
        rm -rf ".agents/skills/$skill" ".claude/skills/$skill"
        echo "    removed retired pal-growth skill $skill"
        ;;
    esac
  fi
done

# 4c. Register the pal-growth MCP server, merging into each provider config so other
# servers (palsync, playwright, the user's own) always survive.
echo "==> Registering the pal-growth MCP server..."
MCP_SCRIPT="$GROWTH_REPO/bin/pal-growth-mcp.js"
WORKSPACE="$(pwd)"
if [ ! -f "$MCP_SCRIPT" ]; then
  echo "Error: missing '$MCP_SCRIPT'." >&2
  exit 1
fi

register_json_mcp() {
  local file="$1"
  PAL_GROWTH_MCP_FILE="$file" \
  PAL_GROWTH_MCP_SCRIPT="$MCP_SCRIPT" \
  PAL_GROWTH_MCP_WORKSPACE="$WORKSPACE" \
  node -e '
    const fs = require("fs");
    const path = require("path");
    const file = process.env.PAL_GROWTH_MCP_FILE;
    const workspace = process.env.PAL_GROWTH_MCP_WORKSPACE;
    // Missing file = fresh config. Any other read or parse failure is fatal: treating a broken
    // config as empty would erase every server in it.
    let text = "";
    try { text = fs.readFileSync(file, "utf8"); }
    catch (e) {
      if (e.code !== "ENOENT") {
        process.stderr.write("Error: cannot read " + file + ": " + e.message + "\n");
        process.exit(1);
      }
    }
    let existing = {};
    if (text.trim() !== "") {
      try { existing = JSON.parse(text); }
      catch (e) {
        process.stderr.write("Error: " + file + " is not valid JSON (" + e.message + "); refusing to overwrite it.\n");
        process.exit(1);
      }
    }
    if (!existing || typeof existing !== "object" || Array.isArray(existing)) {
      process.stderr.write("Error: " + file + " does not contain a JSON object; refusing to overwrite it.\n");
      process.exit(1);
    }
    const servers = existing.mcpServers && typeof existing.mcpServers === "object" && !Array.isArray(existing.mcpServers) ? existing.mcpServers : {};
    const merged = Object.assign({}, existing, {
      mcpServers: Object.assign({}, servers, {
        "pal-growth": {
          command: process.execPath,
          args: [process.env.PAL_GROWTH_MCP_SCRIPT],
          env: { PAL_GROWTH_WORKSPACE: workspace, PALSYNC_WORKSPACE: workspace }
        }
      })
    });
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const tmp = file + ".tmp." + process.pid;
    fs.writeFileSync(tmp, JSON.stringify(merged, null, 2) + "\n");
    fs.renameSync(tmp, file);
  '
}

# Text-level TOML merge: replace only the [mcp_servers.pal-growth] table (and its
# subtables), leave every other line byte-for-byte intact. @iarna/toml is not a pal-growth
# dependency, and the installer must not require `npm install` first.
register_toml_mcp() {
  local file="$1"
  PAL_GROWTH_MCP_FILE="$file" \
  PAL_GROWTH_MCP_SCRIPT="$MCP_SCRIPT" \
  PAL_GROWTH_MCP_WORKSPACE="$WORKSPACE" \
  node -e '
    const fs = require("fs");
    const path = require("path");
    const file = process.env.PAL_GROWTH_MCP_FILE;
    const workspace = process.env.PAL_GROWTH_MCP_WORKSPACE;
    const tq = s => "\"" + String(s).replace(/\\/g, "\\\\").replace(/"/g, "\\\"") + "\"";
    let text = "";
    try { text = fs.readFileSync(file, "utf8"); } catch (e) { /* missing */ }
    // TOML allows both [mcp_servers.pal-growth] and the quoted [mcp_servers."pal-growth"].
    const isPalGrowthHeader = line => /^\s*\[mcp_servers\.(?:"pal-growth"|pal-growth)(?:\.[^\]]*)?\]\s*(?:#.*)?$/.test(line);
    const lines = text.split(/\r?\n/);
    const kept = [];
    for (let i = 0; i < lines.length; i++) {
      if (!isPalGrowthHeader(lines[i])) { kept.push(lines[i]); continue; }
      // Drop this table and its body; the next [table] header stays for normal handling.
      i++;
      while (i < lines.length && !/^\s*\[/.test(lines[i])) i++;
      i--;
    }
    while (kept.length && kept[kept.length - 1].trim() === "") kept.pop();
    const table = [
      "",
      "[mcp_servers.pal-growth]",
      "command = " + tq(process.execPath),
      "args = [" + tq(process.env.PAL_GROWTH_MCP_SCRIPT) + "]",
      "env = { PAL_GROWTH_WORKSPACE = " + tq(workspace) + ", PALSYNC_WORKSPACE = " + tq(workspace) + " }"
    ];
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const tmp = file + ".tmp." + process.pid;
    fs.writeFileSync(tmp, kept.join("\n").replace(/\s*$/, "") + "\n" + table.join("\n") + "\n");
    fs.renameSync(tmp, file);
  '
}

for p in "${RAW_PROVIDERS[@]}"; do
  p="${p#"${p%%[![:space:]]*}"}"
  p="${p%"${p##*[![:space:]]}"}"
  case "$p" in
    "") ;;
    claude) register_json_mcp ".mcp.json"; echo "    claude: .mcp.json" ;;
    codex) register_toml_mcp ".codex/config.toml"; echo "    codex: .codex/config.toml" ;;
    pi) register_json_mcp ".pi/mcp.json"; echo "    pi: .pi/mcp.json" ;;
    *) echo "    $p: no pal-growth MCP config path; skipped (the pal-growth CLI stays available)." ;;
  esac
done

# 5. Copy templates into .agents/growth-templates/
echo "==> Copying templates to .agents/growth-templates/..."
mkdir -p .agents/growth-templates
cp -f "$GROWTH_REPO/templates/"* .agents/growth-templates/

# 6. Idempotently inject or update managed block in CLAUDE.md
echo "==> Updating CLAUDE.md managed block..."
touch CLAUDE.md
GROWTH_BLOCK="$(cat "$GROWTH_REPO/templates/CLAUDE.growth.md")"
export GROWTH_BLOCK

if grep -qF '<!-- pal-growth:start -->' CLAUDE.md; then
  if grep -qF '<!-- pal-growth:end -->' CLAUDE.md; then
    perl -0777 -i -pe 's{<!-- pal-growth:start -->.*?<!-- pal-growth:end -->}{$ENV{GROWTH_BLOCK}}s' CLAUDE.md
  else
    echo "Error: CLAUDE.md contains '<!-- pal-growth:start -->' without closing '<!-- pal-growth:end -->'." >&2
    exit 1
  fi
else
  if [ -s CLAUDE.md ]; then
    printf '\n' >> CLAUDE.md
  fi
  printf '%s\n' "$GROWTH_BLOCK" >> CLAUDE.md
fi

cat <<'EOF'

pal-growth installed successfully.

Next: restart your agent session, then run /growth-init.
For the manual onboarding steps, see the pal-growth README.md.

To update pal-growth or upstream skills later, re-run bin/install.sh from this workspace root.
EOF
