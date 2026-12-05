set -euo pipefail
export EVIDENCE_DIR="${EVIDENCE_DIR:-$PWD/evidence}"
mkdir -p "$EVIDENCE_DIR"
# Run just the renderer suite scenario that exercises image cache rebinds on Android.
# If the repo has an existing command for the suite, prefer it and capture logs.
bun scripts/performance/launch.ts renderer_suite --scenario image-cache-rebind >"$EVIDENCE_DIR/image-cache-rebind.log" 2>&1