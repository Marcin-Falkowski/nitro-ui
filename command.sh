set -e
mkdir -p "$EVIDENCE_DIR"
bun test packages/nitro-ui-renderer/test/useKeyboardLayout.test.tsx >"$EVIDENCE_DIR/bun-test.log" 2>&1
TAIL=$(tail -n 20 "$EVIDENCE_DIR/bun-test.log" || true)
printf '%s
' "$TAIL"