set -euo pipefail
cd packages/nitro-ui-runtime/android
./../../../../apps/example/android/gradlew testDebugUnitTest --tests com.margelo.nitro.renderer.HybridTextInputCompositionTest --no-daemon | tee "$EVIDENCE_DIR/gradle-test.log"