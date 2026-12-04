set -e
mkdir -p "$EVIDENCE_DIR"
bun test packages/nitro-ui-renderer/test/keyboard-layout-follow.test.tsx >"$EVIDENCE_DIR/bun-test.log" 2>&1 || true
tail -n 80 "$EVIDENCE_DIR/bun-test.log"