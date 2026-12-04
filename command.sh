set -euo pipefail
mkdir -p "$EVIDENCE_DIR"
cd apps/example/android
./gradlew --no-daemon app:testDebugUnitTest --tests com.margelo.nitroui.example.ModalSheetStateCallbackTest >"$EVIDENCE_DIR/gradle-test.log" 2>&1
printf 'robolectric modal sheet callback test passed\n'