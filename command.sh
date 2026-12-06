set -euo pipefail
cd apps/example/android
./gradlew :runtime:testDebugUnitTest --tests com.margelo.nitro.renderer.HybridTextInputCompositionTest --no-daemon | tee "$EVIDENCE_DIR/gradle-test.log"