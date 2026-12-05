set -euxo pipefail
cd packages/nitro-ui-renderer
mkdir -p "$EVIDENCE_DIR"
swift test --list > "$EVIDENCE_DIR/swift-test-list.txt"