set -euo pipefail
cd packages/nitro-ui-navigation
swift test --filter NavigationSharedElementViewTests 2>&1 | tee "$EVIDENCE_DIR/swift-test.txt"