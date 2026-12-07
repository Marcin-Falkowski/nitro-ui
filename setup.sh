set -euo pipefail
cd packages/nitro-ui-navigation
swift test --list-tests > "$EVIDENCE_DIR/list-tests.txt"