set -euo pipefail
export EVIDENCE_DIR="${EVIDENCE_DIR:-$PWD/evidence}"
cd apps/example
bun run android --build-only >"$EVIDENCE_DIR/android-build.log" 2>&1 || { code=$?; tail -n 80 "$EVIDENCE_DIR/android-build.log"; exit $code; }
tail -n 40 "$EVIDENCE_DIR/android-build.log"