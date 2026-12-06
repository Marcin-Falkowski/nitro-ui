set -euo pipefail
mkdir -p "$EVIDENCE_DIR"
bun install --frozen-lockfile > "$EVIDENCE_DIR/bun-install.log"
cd apps/example/android
chmod +x gradlew
./gradlew :runtime:tasks --all --no-daemon > "$EVIDENCE_DIR/runtime-tasks.log"
./gradlew :runtime:testDebugUnitTestClasses --no-daemon > "$EVIDENCE_DIR/gradle-setup.log"