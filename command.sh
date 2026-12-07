set -euxo pipefail
cd apps/example/android
chmod +x gradlew
./gradlew :runtime:testDebugUnitTest --tests 'com.margelo.nitro.renderer.ScrollViewKeyboardDismissModeTest' | tee "$EVIDENCE_DIR/scrollview-keyboard-dismiss-mode-test.log"