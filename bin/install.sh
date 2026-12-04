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

echo "==> Installing pal-growth from: $GROWTH_REPO"
echo "==> Providers: $PROVIDERS"

# 1. Install or update impeccable (project-scoped)
echo "==> Installing/updating impeccable (scope: project)..."
npx --yes impeccable install \
  --scope=project \
  --providers="$PROVIDERS" \
  --yes \
  --force </dev/null

# 2. Prune live/generate/craft/native references from impeccable
prune_impeccable() {
  local imp_dir="$1"
  [ -d "$imp_dir" ] || return 0

  local ref_dir
  for ref_dir in "$imp_dir/reference" "$imp_dir/references"; do
    if [ -d "$ref_dir" ]; then
      find "$ref_dir" -maxdepth 1 -type f \
        \( -name 'live*.md' -o -name 'generate*.md' -o -name 'craft*.md' -o -name '*native*.md' \) \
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

echo "==> Pruning unsupported impeccable references (live, generate, craft, native)..."
for imp_dir in .claude/skills/impeccable .agents/skills/impeccable .pi/skills/impeccable; do
  prune_impeccable "$imp_dir"
done

# 3. Cherry-pick the 6 allowed coreyhaines31/marketingskills skills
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

echo "==> Installing 6 cherry-picked coreyhaines31/marketingskills skills..."
if [ "${#SKILL_AGENTS[@]}" -gt 0 ]; then
  npx --yes skills add coreyhaines31/marketingskills \
    --skill product-marketing cro copywriting copy-editing competitor-profiling competitors \
    -a "${SKILL_AGENTS[@]}" \
    -y </dev/null
else
  npx --yes skills add coreyhaines31/marketingskills \
    --skill product-marketing cro copywriting copy-editing competitor-profiling competitors \
    -y </dev/null
fi

# 4. Install custom pal-growth skills (.agents/skills + .claude/skills symlinks) and proposals/
echo "==> Installing custom pal-growth skills and proposals/..."
mkdir -p .agents/skills .claude/skills proposals
for skill in seo-direction growth-propose growth-execute; do
  if [ ! -f "$GROWTH_REPO/skills/$skill/SKILL.md" ]; then
    echo "Error: missing '$GROWTH_REPO/skills/$skill/SKILL.md'." >&2
    exit 1
  fi
  rm -rf ".agents/skills/$skill"
  cp -R "$GROWTH_REPO/skills/$skill" ".agents/skills/$skill"
  rm -rf ".claude/skills/$skill"
  ln -s "../../.agents/skills/$skill" ".claude/skills/$skill"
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

First-Run Onboarding Order (7 steps):
  1. Connect palsync & AuditHelm in this workspace (run audithelm-init; verify pal_* and audithelm_* MCP tools).
  2. Run /impeccable init (or /impeccable document) to create PRODUCT.md and DESIGN.md (tokens, patterns, tone only).
  3. Run product-marketing to create .agents/product-marketing.md (ICP, offers, pricing, proof points, VoC, competitors).
  4. Run competitor-profiling + web-research-mcp to create dated dossiers in .agents/competitors/<slug>.md (<90d old).
  5. Run seo-direction to pull AuditHelm telemetry, validate live SERPs via web-research-mcp, set 80/20 tiers & Do-Not-Chase, and write STRATEGY.md.
  6. Run growth-propose (read-only Stage 1) to generate atomic Status: DRAFT proposals in proposals/NNN-<slug>.md; review and flip approved items to Status: APPROVED.
  7. Run growth-execute (Stage 2) on one Status: APPROVED proposal at a time (Pass A SEO -> Pass B Copy -> Pass C Design -> pal_push test instance -> verification gates -> Status: SHIPPED_TEST).

To update pal-growth or upstream skills later, re-run bin/install.sh from this workspace root.
EOF
