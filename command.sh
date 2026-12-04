set -euo pipefail
export EVIDENCE_DIR="${EVIDENCE_DIR:-$(pwd)/evidence}"
cd packages/nitro-ui-runtime/android
./gradlew testDebugUnitTest --tests com.margelo.nitro.renderer.TextMeasurementBaselineTest | tee "$EVIDENCE_DIR/text-baseline-test.log"