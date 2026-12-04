set -euo pipefail
bun install >"$EVIDENCE_DIR/bun-install.log" 2>&1
cd apps/example/android
./gradlew --no-daemon app:testDebugUnitTest >"$EVIDENCE_DIR/gradle-setup.log" 2>&1 || true