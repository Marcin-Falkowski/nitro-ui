set -euo pipefail
export EVIDENCE_DIR="${EVIDENCE_DIR:-$PWD/evidence}"
./packages/nitro-ui-runtime/android/gradlew -p packages/nitro-ui-runtime/android testDebugUnitTest --tests com.margelo.nitro.networking.FetchRequestEndStreamTest --stacktrace >"$EVIDENCE_DIR/gradle-test.log" 2>&1
printf '\nLast test lines:\n'
tail -n 40 "$EVIDENCE_DIR/gradle-test.log"