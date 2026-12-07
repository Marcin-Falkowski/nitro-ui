set -euxo pipefail
bun install --frozen-lockfile > "$EVIDENCE_DIR/bun-install.log"
bun run prepare-native > "$EVIDENCE_DIR/prepare-native.log"
cd packages/nitro-ui-runtime/android
chmod +x ../../../apps/example/android/gradlew || true
./gradlew --version > "$EVIDENCE_DIR/gradle-version.txt"