#!/usr/bin/env bash
# Repo check for pal-growth (used by the Claude verify gate and before each commit).
set -euo pipefail
cd "$(dirname "$0")/.."
bash -n bin/install.sh
test -x bin/install.sh
for f in skills/*/SKILL.md; do
  name=$(basename "$(dirname "$f")")
  head -n 1 "$f" | grep -qx -- '---' || { echo "$f: missing YAML frontmatter" >&2; exit 1; }
  grep -qx "name: $name" "$f" || { echo "$f: name must be $name" >&2; exit 1; }
  grep -q '^description:' "$f" || { echo "$f: missing description" >&2; exit 1; }
done
npm test --silent
