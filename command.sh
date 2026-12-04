set -euo pipefail
export EVIDENCE_DIR="${EVIDENCE_DIR:-$(pwd)/evidence}"
cd apps/example/android
./gradlew :runtime:testDebugUnitTest --tests com.margelo.nitro.renderer.TextMeasurementBaselineTest | tee "$EVIDENCE_DIR/text-measurement-baseline-test.log"