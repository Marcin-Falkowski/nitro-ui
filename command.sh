set -euo pipefail
export EVIDENCE_DIR="${EVIDENCE_DIR:-$PWD/evidence}"
mkdir -p "$EVIDENCE_DIR"
cd packages/nitro-modules
swift test --filter BuildSmokeTests >"$EVIDENCE_DIR/swift-test.log" 2>&1
status=$?
tail -n 40 "$EVIDENCE_DIR/swift-test.log"
exit $status