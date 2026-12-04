set -euo pipefail
export EVIDENCE_DIR="${EVIDENCE_DIR:-$(pwd)/evidence}"
cd apps/example/android
./gradlew :runtime:testDebugUnitTest --tests 'com.margelo.nitro.navigation.ViewStateAriaModalTest' >"$EVIDENCE_DIR/gradle-test.log" 2>&1 || { tail -n 120 "$EVIDENCE_DIR/gradle-test.log"; exit 1; }
tail -n 80 "$EVIDENCE_DIR/gradle-test.log"