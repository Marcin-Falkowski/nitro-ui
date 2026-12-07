set -euxo pipefail
bun install --frozen-lockfile > "$EVIDENCE_DIR/bun-install.log"
bun run prepare-native > "$EVIDENCE_DIR/prepare-native.log"
cd apps/example/android
chmod +x gradlew
./gradlew :runtime:testDebugUnitTest --version > "$EVIDENCE_DIR/gradle-version.txt"