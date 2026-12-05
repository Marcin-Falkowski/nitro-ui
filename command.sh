set -euo pipefail
cd apps/example/android
./gradlew :runtime:testDebugUnitTest --tests com.margelo.nitro.renderer.HybridTextInputThemeColorTest --stacktrace --no-daemon | tee "$EVIDENCE_DIR/hybrid-textinput-theme-color.log"