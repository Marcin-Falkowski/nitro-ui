cd apps/example
bun run test:android -- --device emulator-5554 text-layout | tee "$EVIDENCE_DIR/text-layout.log"