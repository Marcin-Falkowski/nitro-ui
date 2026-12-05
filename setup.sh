set -euo pipefail
mkdir -p "$EVIDENCE_DIR"
SWIFT_FILE="packages/nitro-ui-renderer/Tests/KeyboardAnimationProbe/KeyboardAnimationProbe.swift"
swiftc "$SWIFT_FILE" -o "$EVIDENCE_DIR/keyboard-animation-probe"