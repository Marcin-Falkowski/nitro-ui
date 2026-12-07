set -euo pipefail
export EVIDENCE_DIR="${EVIDENCE_DIR:-$PWD/evidence}"
cd packages/nitro-ui-runtime/android
(./gradlew testDebugUnitTest --tests com.margelo.nitro.networking.FetchRequestEndStreamTest --stacktrace || gradle testDebugUnitTest --tests com.margelo.nitro.networking.FetchRequestEndStreamTest --stacktrace) >"$EVIDENCE_DIR/gradle-test.log" 2>&1
printf '\nLast test lines:\n'
tail -n 40 "$EVIDENCE_DIR/gradle-test.log"