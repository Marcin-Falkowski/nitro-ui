set -euo pipefail
cd apps/example/android
./gradlew :runtime:testDebugUnitTest --tests com.margelo.nitro.renderer.HybridTextInputSpellCheckTest --stacktrace --info | tee "$EVIDENCE_DIR/gradle-spellcheck-test.log"
if [ -d ../.nitro/android/runtime/build/test-results/testDebugUnitTest ]; then cp -R ../.nitro/android/runtime/build/test-results/testDebugUnitTest "$EVIDENCE_DIR/"; fi
