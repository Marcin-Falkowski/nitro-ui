set -euo pipefail
mkdir -p "$EVIDENCE_DIR"
bun install --frozen-lockfile > "$EVIDENCE_DIR/bun-install.log"
bun run prepare-native > "$EVIDENCE_DIR/prepare-native.log"
cd packages/nitro-ui-runtime/android
chmod +x ../../../../apps/example/android/gradlew || true
./../../../../apps/example/android/gradlew tasks --no-daemon > "$EVIDENCE_DIR/gradle-tasks.log"