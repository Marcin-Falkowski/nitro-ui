set -euo pipefail
mkdir -p "$EVIDENCE_DIR"
cd apps/example/android
./gradlew :runtime:testDebugUnitTest --tests com.margelo.nitro.renderer.ViewStateClippingTest --stacktrace | tee "$EVIDENCE_DIR/viewstate-clipping-test.log"