set -e
export EVIDENCE_DIR="${EVIDENCE_DIR:-$(pwd)/evidence}"
mkdir -p "$EVIDENCE_DIR"
cd apps/example/android
./gradlew --no-daemon :runtime:testDebugUnitTest --tests com.margelo.nitro.navigation.SharedElementChangeBoundsTest | tee "$EVIDENCE_DIR/shared-element-change-bounds-test.log"
find ../.nitro/android/runtime-build/test-results -name '*.xml' -exec cp {} "$EVIDENCE_DIR"/ \; 2>/dev/null || true
find ../../packages/nitro-ui-runtime/android/build/test-results -name '*.xml' -exec cp {} "$EVIDENCE_DIR"/ \; 2>/dev/null || true