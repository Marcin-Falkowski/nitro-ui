set -euo pipefail
mkdir -p "$EVIDENCE_DIR"
swiftc packages/nitro-ui-renderer/Tests/KeyboardAnimationProbe.swift -o "$EVIDENCE_DIR/keyboard-animation-probe"