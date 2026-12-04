set -euo pipefail
cd apps/example/android
./gradlew :app:testDebugUnitTest --tests com.margelo.nitro.renderer.HybridTextInputSpellCheckTest --stacktrace --info | tee "$EVIDENCE_DIR/gradle-spellcheck-test.log"
