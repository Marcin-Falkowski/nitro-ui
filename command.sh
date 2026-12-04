set -euo pipefail
export EVIDENCE_DIR="${EVIDENCE_DIR:-$PWD/evidence}"
mkdir -p "$EVIDENCE_DIR"
cd apps/example/android
./gradlew :app:connectedDebugAndroidTest -Pandroid.testInstrumentationRunnerArguments.class=com.margelo.nitro.renderer.ViewStateClippingInstrumentedTest >"$EVIDENCE_DIR/viewstate-instrumented.log" 2>&1 || { tail -n 120 "$EVIDENCE_DIR/viewstate-instrumented.log"; exit 1; }
tail -n 80 "$EVIDENCE_DIR/viewstate-instrumented.log"