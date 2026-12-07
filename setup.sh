set -euo pipefail
bun --version > "$EVIDENCE_DIR/bun-version.txt"
java -version > "$EVIDENCE_DIR/java-version.txt" 2>&1
bun install --frozen-lockfile > "$EVIDENCE_DIR/bun-install.txt" 2>&1
bun run prepare-native > "$EVIDENCE_DIR/prepare-native.txt" 2>&1
cd packages/nitro-ui-navigation
swift test list > "$EVIDENCE_DIR/swift-test-list.txt" 2>&1