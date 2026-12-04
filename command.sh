set -euo pipefail
cd apps/example/android
./gradlew :app:testDebugUnitTest --tests com.margelo.nitro.renderer.HybridTextInputSpellCheckTest --stacktrace --info | tee "$EVIDENCE_DIR/gradle-spellcheck-test.log"
if [ -d app/build/test-results/testDebugUnitTest ]; then cp -R app/build/test-results/testDebugUnitTest "$EVIDENCE_DIR/"; fi
