set -euo pipefail
export EVIDENCE_DIR="${EVIDENCE_DIR:-$PWD/evidence}"
mkdir -p "$EVIDENCE_DIR"
./gradlew -p packages/nitro-ui-runtime/android testDebugUnitTest --tests com.margelo.nitro.renderer.SoftwareCanvasShadowSnapshotTest >"$EVIDENCE_DIR/test.log" 2>&1
printf 'last lines:\n'
tail -n 60 "$EVIDENCE_DIR/test.log"