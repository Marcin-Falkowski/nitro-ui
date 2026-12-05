set -euo pipefail
mkdir -p "$EVIDENCE_DIR"
cd apps/example
bun install >"$EVIDENCE_DIR/bun-install.log" 2>&1
bun x nitro-ui prepare >"$EVIDENCE_DIR/nitro-prepare.log" 2>&1
test -f .nitro/android/paths.properties
cd android
chmod +x gradlew
./gradlew --no-daemon :runtime:tasks --all >"$EVIDENCE_DIR/runtime-tasks.log" 2>&1