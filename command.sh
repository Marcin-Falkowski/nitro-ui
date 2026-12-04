set -euo pipefail
mkdir -p "$EVIDENCE_DIR"
cd packages/nitro-ui-navigation/android
./gradlew --no-daemon testDebugUnitTest --tests com.margelo.nitro.navigation.ModalSheetStateCallbackTest >"$EVIDENCE_DIR/gradle-test.log" 2>&1
find . -path '*test-results*TEST-com.margelo.nitro.navigation.ModalSheetStateCallbackTest.xml' -exec cp {} "$EVIDENCE_DIR/" \; || true
printf 'ModalSheetStateCallbackTest passed\n'