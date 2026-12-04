set -euo pipefail
mkdir -p "$EVIDENCE_DIR"
bun install >"$EVIDENCE_DIR/bun-install.log" 2>&1
cd packages/nitro-ui-navigation/android
./gradlew --no-daemon testDebugUnitTestClasses >"$EVIDENCE_DIR/gradle-compile-tests.log" 2>&1