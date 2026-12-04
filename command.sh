set -euo pipefail
cd apps/example/android
./gradlew --no-daemon --console=plain :runtime:testDebugUnitTest --tests com.margelo.nitro.renderer.HybridTextInputSpellCheckTest --stacktrace 2>&1 | tee "$EVIDENCE_DIR/gradle-runtime-spellcheck-test.log"
status=${PIPESTATUS[0]}
mkdir -p "$EVIDENCE_DIR/artifacts"
find .. -path '*/build/test-results/testDebugUnitTest/*' -type f -print -exec cp --parents {} "$EVIDENCE_DIR/artifacts" \; || true
find .. -path '*/build/reports/tests/testDebugUnitTest/*' -type f -print -exec cp --parents {} "$EVIDENCE_DIR/artifacts" \; || true
exit $status