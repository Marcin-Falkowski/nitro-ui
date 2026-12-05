set -euo pipefail
mkdir -p "$EVIDENCE_DIR"
cd apps/example/android
./gradlew --no-daemon -p ../../packages/nitro-ui-runtime/android -PnitroUIConfigDirectory="$PWD/../../packages/nitro-ui-runtime/android/test-config" testDebugUnitTest --tests com.margelo.nitroui.runtime.NitroActivitySplashTransferTest >"$EVIDENCE_DIR/gradle-test.log" 2>&1
status=$?
tail -n 80 "$EVIDENCE_DIR/gradle-test.log"
exit $status