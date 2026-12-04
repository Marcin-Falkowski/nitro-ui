set -euo pipefail
export EVIDENCE_DIR=${EVIDENCE_DIR:-$PWD/evidence}
mkdir -p "$EVIDENCE_DIR"
cd apps/example/android
./gradlew :runtime:testDebugUnitTest --tests 'com.margelo.nitro.renderer.HybridTextInputSecureTextEntryTest' --stacktrace --no-daemon | tee "$EVIDENCE_DIR/gradle-test.log"
cp ../.nitro/config/runtime-build/test-results/testDebugUnitTest/TEST-com.margelo.nitro.renderer.HybridTextInputSecureTextEntryTest.xml "$EVIDENCE_DIR/" 2>/dev/null || cp runtime/build/test-results/testDebugUnitTest/TEST-com.margelo.nitro.renderer.HybridTextInputSecureTextEntryTest.xml "$EVIDENCE_DIR/"