set -euo pipefail
mkdir -p "$EVIDENCE_DIR"
cd apps/example
bun install >"$EVIDENCE_DIR/bun-install.log" 2>&1
bun run nitro-ui prepare >"$EVIDENCE_DIR/nitro-prepare.log" 2>&1
cd ../..
cd packages/nitro-ui-runtime/android
chmod +x gradlew
./gradlew --no-daemon tasks --all >"$EVIDENCE_DIR/runtime-tasks.log" 2>&1