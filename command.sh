set -euo pipefail
cd packages/nitro-ui-renderer/android
./gradlew testDebugUnitTest --tests com.margelo.nitro.renderer.HybridTextInputSpellCheckTest --stacktrace --info | tee "$EVIDENCE_DIR/gradle-spellcheck-test.log"
if [ -d build/test-results/testDebugUnitTest ]; then cp -R build/test-results/testDebugUnitTest "$EVIDENCE_DIR/"; fi
