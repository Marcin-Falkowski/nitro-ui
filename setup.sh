set -euo pipefail
mkdir -p "$EVIDENCE_DIR"
swift --version > "$EVIDENCE_DIR/swift-version.txt"
