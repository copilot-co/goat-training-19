#!/usr/bin/env bash
# Sets up the broken-build track: creates the "Checkout refactor" branch and opens PR #42.
#
#   <exercises>/scripts/open-pr-42.sh                 run from inside your goat-app clone
#   <exercises>/scripts/open-pr-42.sh --local         create the branch locally only (no push, no PR)
#   <exercises>/scripts/open-pr-42.sh --app ~/goat    point at the clone explicitly
#
# Same as: node scripts/goat.mjs setup broken-build [--local] [--app <path>]
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
node "$HERE/goat.mjs" setup broken-build "$@"
if [[ " $* " != *" --local "* ]]; then
  echo "This is your 'PR #42'. GitHub may assign a different number; use the number printed above."
  echo "The CI workflow will report 'CI / Build' as failed at the TypeScript step."
fi
