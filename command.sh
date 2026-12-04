set -euo pipefail
export EVIDENCE_DIR=${EVIDENCE_DIR:-$PWD/evidence}
mkdir -p "$EVIDENCE_DIR"
RUNTIME_DIR=$(sed -n 's/^runtimeDirectory=//p' apps/example/.nitro/android/paths.properties | tail -n 1)
test -n "$RUNTIME_DIR"
cd apps/example/android
./gradlew :runtime:testDebugUnitTest --tests 'com.margelo.nitro.renderer.HybridTextInputSecureTextEntryTest' --stacktrace | tee "$EVIDENCE_DIR/gradle-test.log"
find "$RUNTIME_DIR" -path '*TEST-com.margelo.nitro.renderer.HybridTextInputSecureTextEntryTest.xml' -print -quit | xargs -r -I{} cp '{}' "$EVIDENCE_DIR/"
