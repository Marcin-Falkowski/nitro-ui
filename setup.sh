set -euo pipefail
export EVIDENCE_DIR=${EVIDENCE_DIR:-$PWD/evidence}
mkdir -p "$EVIDENCE_DIR"
bun install --frozen-lockfile >"$EVIDENCE_DIR/bun-install.log" 2>&1
bunx nitro-ui prepare >"$EVIDENCE_DIR/prepare.log" 2>&1 || { tail -n 120 "$EVIDENCE_DIR/prepare.log"; exit 1; }
test -f apps/example/.nitro/android/paths.properties || { echo 'missing apps/example/.nitro/android/paths.properties'; exit 1; }
cd apps/example/android
./gradlew :runtime:testDebugUnitTestClasses --stacktrace --no-daemon >"$EVIDENCE_DIR/test-classes.log" 2>&1 || { tail -n 120 "$EVIDENCE_DIR/test-classes.log"; exit 1; }