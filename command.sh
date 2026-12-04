set -euo pipefail
export EVIDENCE_DIR="${EVIDENCE_DIR:-$(pwd)/evidence}"
cd apps/example/android
./gradlew :app:testDebugUnitTest --tests 'com.margelo.nitroui.example.ViewStateAriaModalTest' >"$EVIDENCE_DIR/gradle-test.log" 2>&1 || { tail -n 120 "$EVIDENCE_DIR/gradle-test.log"; exit 1; }
tail -n 60 "$EVIDENCE_DIR/gradle-test.log"