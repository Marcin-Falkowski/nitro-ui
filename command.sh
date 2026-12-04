set -euo pipefail
export EVIDENCE_DIR=${EVIDENCE_DIR:-$PWD/evidence}
mkdir -p "$EVIDENCE_DIR"
cd apps/example/android
./gradlew :runtime:testDebugUnitTest --tests 'com.margelo.nitro.renderer.HybridTextInputSecureTextEntryTest' --stacktrace | tee "$EVIDENCE_DIR/gradle-test.log"
cp ../../packages/nitro-ui-runtime/runtime-build/test-results/testDebugUnitTest/TEST-com.margelo.nitro.renderer.HybridTextInputSecureTextEntryTest.xml "$EVIDENCE_DIR/"