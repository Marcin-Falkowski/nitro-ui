set -euxo pipefail
export EVIDENCE_DIR=${EVIDENCE_DIR:-$PWD/evidence}
mkdir -p "$EVIDENCE_DIR"
# Resolve public package dependencies used by SwiftPM.
cd packages/react-nitro-networking
swift package resolve >"$EVIDENCE_DIR/swift-package-resolve.log" 2>&1