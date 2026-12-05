set -euo pipefail
mkdir -p "$EVIDENCE_DIR"
cd packages/nitro-ui-runtime/android
../../../../gradlew testDebugUnitTest --tests com.margelo.nitro.renderer.ViewStateClippingTest --stacktrace | tee "$EVIDENCE_DIR/viewstate-clipping-test.log"