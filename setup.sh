set -euo pipefail
export EVIDENCE_DIR="${EVIDENCE_DIR:-$PWD/evidence}"
mkdir -p "$EVIDENCE_DIR"
cd packages/nitro-modules
swift package resolve >"$EVIDENCE_DIR/swift-package-resolve.log" 2>&1