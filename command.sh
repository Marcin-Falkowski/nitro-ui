set -euo pipefail
mkdir -p "$EVIDENCE_DIR"
cd apps/example/android
./gradlew :packages:nitro-ui-runtime:testDebugUnitTest --tests com.margelo.nitro.renderer.ViewStateClippingTest | tee "$EVIDENCE_DIR/viewstate-clipping-test.log"