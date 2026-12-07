set -euxo pipefail
cd apps/example/android
./gradlew :runtime:testDebugUnitTest --tests 'com.margelo.nitro.renderer.ScrollViewKeyboardDismissDispatchTest' | tee "$EVIDENCE_DIR/scrollview-keyboard-dismiss-dispatch-test.log"