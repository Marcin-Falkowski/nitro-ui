set -euo pipefail
cd apps/example/android
mkdir -p "$EVIDENCE_DIR"
./gradlew --no-daemon :app:testDebugUnitTest --tests com.margelo.nitro.renderer.SoftwareCanvasShadowSnapshotTest >"$EVIDENCE_DIR/gradle-test.log" 2>&1
status=$?
tail -n 60 "$EVIDENCE_DIR/gradle-test.log"
exit $status