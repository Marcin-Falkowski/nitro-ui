set -euo pipefail
mkdir -p "$EVIDENCE_DIR"
bun install --frozen-lockfile > "$EVIDENCE_DIR/bun-install.log"
bun run prepare-native > "$EVIDENCE_DIR/prepare-native.log"
cd apps/example/android
chmod +x gradlew
./gradlew :runtime:testDebugUnitTestClasses --no-daemon > "$EVIDENCE_DIR/gradle-setup.log"