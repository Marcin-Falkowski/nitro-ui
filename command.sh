set -euo pipefail
mkdir -p "$EVIDENCE_DIR"
cd apps/example/android
./gradlew --no-daemon app:testDebugUnitTest --tests com.margelo.nitroui.example.ModalSheetStateCallbackTest >"$EVIDENCE_DIR/gradle-test.log" 2>&1
cp app/build/test-results/testDebugUnitTest/TEST-com.margelo.nitroui.example.ModalSheetStateCallbackTest.xml "$EVIDENCE_DIR/" || true
printf 'ModalSheetStateCallbackTest passed\n'