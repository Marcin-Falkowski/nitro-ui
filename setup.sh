set -euo pipefail
export EVIDENCE_DIR=${EVIDENCE_DIR:-$PWD/evidence}
mkdir -p "$EVIDENCE_DIR"
bun install --frozen-lockfile >"$EVIDENCE_DIR/bun-install.log" 2>&1
bunx nitro-ui prepare >"$EVIDENCE_DIR/prepare.log" 2>&1
cd apps/example/android
./gradlew :runtime:testDebugUnitTestClasses --stacktrace --info >"$EVIDENCE_DIR/test-classes.log" 2>&1