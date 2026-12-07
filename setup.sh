set -euo pipefail
export EVIDENCE_DIR="${EVIDENCE_DIR:-$PWD/evidence}"
mkdir -p "$EVIDENCE_DIR"
bun -v >/dev/null
./gradlew -p packages/nitro-ui-runtime/android prepareRobolectricSdk testDebugUnitTestClasses >"$EVIDENCE_DIR/setup.log" 2>&1