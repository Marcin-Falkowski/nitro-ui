set -euo pipefail
bun install --frozen-lockfile
mkdir -p "$EVIDENCE_DIR"
cd apps/example/android
chmod +x gradlew
./gradlew :runtime:testDebugUnitTestClasses --no-daemon > "$EVIDENCE_DIR/gradle-setup.log"