#!/usr/bin/env bash
# Copies the reference files for exercises 1 through N of a track into your goat-app checkout.
#
#   <exercises>/scripts/catch-up.sh 3                      broken-build track, run inside goat-app
#   <exercises>/scripts/catch-up.sh 3 --track launch-day   another track
#   <exercises>/scripts/catch-up.sh 3 --app ~/goat         point at the clone explicitly
#
# GOAT_TRACK and GOAT_APP_DIR can also hold the track and path. This wraps scripts/goat.mjs.
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
N="${1:-}"; shift || true
TRACK="${GOAT_TRACK:-broken-build}"
ARGS=()
while [[ $# -gt 0 ]]; do
  case "$1" in
    --track) TRACK="${2:-}"; shift 2 ;;
    --app) ARGS+=(--app "${2:-}"); shift 2 ;;
    *) echo "Unknown option: $1" >&2; exit 1 ;;
  esac
done
exec node "$HERE/goat.mjs" catch-up "$TRACK" "$N" ${ARGS[@]+"${ARGS[@]}"}
