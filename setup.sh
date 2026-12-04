mkdir -p "$EVIDENCE_DIR"
cd apps/example
bun install
bun scripts/prepare-native.ts
cd android