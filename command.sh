set -euo pipefail
cd apps/example/android
mkdir -p "$EVIDENCE_DIR"
./gradlew --no-daemon --console=plain :runtime:testDebugUnitTest --tests com.margelo.nitro.renderer.HybridTextInputSpellCheckTest --stacktrace 2>&1 | tee "$EVIDENCE_DIR/gradle-runtime-spellcheck-test.log"
status=${PIPESTATUS[0]}
mkdir -p "$EVIDENCE_DIR/artifacts"
find ../.nitro/android/runtime-build -path '*/test-results/testDebugUnitTest/*' -type f -print -exec cp --parents {} "$EVIDENCE_DIR/artifacts" \; || true
find ../.nitro/android/runtime-build -path '*/reports/tests/testDebugUnitTest/*' -type f -print -exec cp --parents {} "$EVIDENCE_DIR/artifacts" \; || true
exit $status