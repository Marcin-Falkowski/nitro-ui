set -e
export EVIDENCE_DIR="${EVIDENCE_DIR:-$(pwd)/evidence}"
mkdir -p "$EVIDENCE_DIR"
cd packages/nitro-ui-runtime/android
./gradlew --no-daemon testDebugUnitTest --tests com.margelo.nitro.navigation.SharedElementChangeBoundsTest >/dev/null 2>"$EVIDENCE_DIR/gradle-stderr.txt" || true