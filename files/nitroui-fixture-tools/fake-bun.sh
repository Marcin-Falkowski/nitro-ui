#!/usr/bin/env bash
# Stand-in for bun: writes the declared outputs and logs each invocation.
set -e
out=""; assets=""
while [ $# -gt 0 ]; do
  case "$1" in
    --output) out="$2"; shift 2;;
    --android-assets-dir) assets="$2"; shift 2;;
    *) shift;;
  esac
done
mkdir -p "$(dirname "$out")" "$assets"
echo "// $(date +%s%N)" > "$out"
echo run >> "$(dirname "$0")/runs.log"
