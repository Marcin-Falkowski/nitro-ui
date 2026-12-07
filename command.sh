set -euxo pipefail
cd apps/example/android
chmod +x gradlew
./gradlew :runtime:testDebugUnitTest --tests 'com.margelo.nitro.renderer.NitroScrollViewKeyboardDismissTest' | tee "$EVIDENCE_DIR/nitro-scrollview-keyboard-dismiss-test.log"