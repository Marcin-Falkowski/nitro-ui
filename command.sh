set -euo pipefail
mkdir -p "$EVIDENCE_DIR"
./gradlew :packages:nitro-ui-runtime:android:testDebugUnitTest --tests com.margelo.nitro.renderer.ViewStateClippingTest --stacktrace | tee "$EVIDENCE_DIR/viewstate-clipping-test.log"