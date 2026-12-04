set -e
export EVIDENCE_DIR="${EVIDENCE_DIR:-$(pwd)/evidence}"
mkdir -p "$EVIDENCE_DIR"
cd packages/nitro-ui-runtime/android
./gradlew --no-daemon testDebugUnitTest --tests com.margelo.nitro.navigation.SharedElementChangeBoundsTest | tee "$EVIDENCE_DIR/shared-element-change-bounds-test.log"
cp -f build/test-results/testDebugUnitTest/*.xml "$EVIDENCE_DIR"/ 2>/dev/null || true