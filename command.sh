set -euo pipefail
export EVIDENCE_DIR="${EVIDENCE_DIR:-$PWD/evidence}"
mkdir -p "$EVIDENCE_DIR"
cd packages/nitro-ui-renderer/android
./gradlew testDebugUnitTest --tests com.margelo.nitro.renderer.ViewStateClippingTest >"$EVIDENCE_DIR/viewstate-test.log" 2>&1 || { tail -n 120 "$EVIDENCE_DIR/viewstate-test.log"; exit 1; }
tail -n 40 "$EVIDENCE_DIR/viewstate-test.log"