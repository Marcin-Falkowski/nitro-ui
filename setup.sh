set -euo pipefail
mkdir -p "$EVIDENCE_DIR"
cd apps/example
bun install >"$EVIDENCE_DIR/bun-install.log" 2>&1
bun x nitro-ui prepare >"$EVIDENCE_DIR/nitro-prepare.log" 2>&1
cd ../../packages/nitro-ui-runtime/android
chmod +x gradlew
./gradlew --no-daemon help >"$EVIDENCE_DIR/gradle-help.log" 2>&1