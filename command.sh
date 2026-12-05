set -euo pipefail
mkdir -p "$EVIDENCE_DIR"
cd packages/nitro-ui-runtime/android
./gradlew --no-daemon -PnitroUIConfigDirectory="$PWD/test-config" testDebugUnitTest --tests com.margelo.nitroui.runtime.NitroActivitySplashTransferTest >"$EVIDENCE_DIR/gradle-test.log" 2>&1
status=$?
tail -n 80 "$EVIDENCE_DIR/gradle-test.log"
exit $status