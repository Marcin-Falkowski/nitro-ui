set -e
mkdir -p "$EVIDENCE_DIR"
bun test packages/nitro-ui-renderer/test/useKeyboardLayout-types.test.ts >"$EVIDENCE_DIR/bun-test.log" 2>&1
bun run --filter nitro-ui-renderer typecheck >"$EVIDENCE_DIR/typecheck.log" 2>&1
printf 'bun test ok\n'
printf 'typecheck ok\n'