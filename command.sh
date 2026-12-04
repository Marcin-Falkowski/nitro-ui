set -euo pipefail
export EVIDENCE_DIR=${EVIDENCE_DIR:-$PWD/evidence}
mkdir -p "$EVIDENCE_DIR"
cd packages/nitro-ui-runtime/android
../../node_modules/.bin/gradle testDebugUnitTest --tests 'com.margelo.nitro.renderer.HybridTextInputSecureTextEntryTest' --stacktrace | tee "$EVIDENCE_DIR/gradle-test.log"
cp ../.nitro-ui/runtime-build/test-results/testDebugUnitTest/TEST-com.margelo.nitro.renderer.HybridTextInputSecureTextEntryTest.xml "$EVIDENCE_DIR/" 2>/dev/null || cp .nitro-ui/runtime-build/test-results/testDebugUnitTest/TEST-com.margelo.nitro.renderer.HybridTextInputSecureTextEntryTest.xml "$EVIDENCE_DIR/" 2>/dev/null || true