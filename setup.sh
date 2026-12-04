set -euo pipefail
export EVIDENCE_DIR=${EVIDENCE_DIR:-$PWD/evidence}
mkdir -p "$EVIDENCE_DIR"
bun install --frozen-lockfile >"$EVIDENCE_DIR/bun-install.log" 2>&1
bunx nitro-ui prepare >"$EVIDENCE_DIR/prepare.log" 2>&1
test -f apps/example/.nitro/android/paths.properties
mkdir -p apps/example/android/runtime/src/test/java/com/margelo/nitro/renderer
cd apps/example/android
./gradlew :runtime:testDebugUnitTestClasses --stacktrace >"$EVIDENCE_DIR/test-classes.log" 2>&1 || { tail -n 120 "$EVIDENCE_DIR/test-classes.log"; exit 1; }