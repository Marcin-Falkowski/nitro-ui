set -euo pipefail
export EVIDENCE_DIR="${EVIDENCE_DIR:-$(pwd)/evidence}"
cd packages/nitro-ui-renderer/android
./gradlew testDebugUnitTest --tests 'com.margelo.nitro.renderer.ViewStateAriaModalTest' >"$EVIDENCE_DIR/gradle-test.log" 2>&1 || { tail -n 80 "$EVIDENCE_DIR/gradle-test.log"; exit 1; }
tail -n 40 "$EVIDENCE_DIR/gradle-test.log"