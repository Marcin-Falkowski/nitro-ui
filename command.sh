cd packages/nitro-ui-renderer
mkdir -p "$EVIDENCE_DIR"
bun test src/hooks/useKeyboardLayout.test.tsx | tee "$EVIDENCE_DIR/useKeyboardLayout.test.log"