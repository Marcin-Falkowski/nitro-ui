set -euo pipefail
cd packages/nitro-ui-runtime/android
mkdir -p "$EVIDENCE_DIR"
./gradlew --no-daemon testDebugUnitTest --tests com.margelo.nitro.renderer.SoftwareCanvasShadowSnapshotTest >"$EVIDENCE_DIR/gradle-test.log" 2>&1
status=$?
tail -n 80 "$EVIDENCE_DIR/gradle-test.log"
exit $status