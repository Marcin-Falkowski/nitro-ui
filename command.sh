set -euxo pipefail
cd packages/nitro-ui-runtime/android
./gradlew testDebugUnitTest --tests 'com.margelo.nitro.renderer.ScrollViewKeyboardDismissModeTest' | tee "$EVIDENCE_DIR/scrollview-keyboard-dismiss-mode-test.log"