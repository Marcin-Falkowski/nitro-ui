set -euo pipefail
export EVIDENCE_DIR="${EVIDENCE_DIR:-$PWD/evidence}"
mkdir -p "$EVIDENCE_DIR"
./gradlew :packages:nitro-ui-runtime:testDebugUnitTest --tests com.margelo.nitroui.runtime.SoftwareCanvasShadowSnapshotTest > "$EVIDENCE_DIR/test.log" 2>&1
printf 'last lines:\n'
tail -n 40 "$EVIDENCE_DIR/test.log"