set -euo pipefail
export EVIDENCE_DIR=${EVIDENCE_DIR:-$PWD/evidence}
mkdir -p "$EVIDENCE_DIR"
cd apps/example/android
./gradlew :runtime:testDebugUnitTest --tests 'com.margelo.nitro.renderer.HybridTextInputSecureTextEntryTest' --stacktrace | tee "$EVIDENCE_DIR/gradle-test.log"
find ../.nitro -path '*test-results*TEST-com.margelo.nitro.renderer.HybridTextInputSecureTextEntryTest.xml' -o -path '*runtime-build/test-results*TEST-com.margelo.nitro.renderer.HybridTextInputSecureTextEntryTest.xml' | head -n 1 | xargs -r -I{} cp '{}' "$EVIDENCE_DIR/"
