set -euo pipefail
cd packages/nitro-ui-renderer/android
./gradlew test --tests com.margelo.nitro.renderer.HybridTextInputCompositionTest | tee "$EVIDENCE_DIR/gradle-test.log"