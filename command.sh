set -euo pipefail
cd apps/example/android
./gradlew :runtime:testDebugUnitTest --tests com.margelo.nitro.core.HybridLinkingIntentPersistenceTest | tee "$EVIDENCE_DIR/test.log"
cp -R ../.nitro/android/runtime-build/test-results/testDebugUnitTest "$EVIDENCE_DIR/test-results" || true
cp -R ../.nitro/android/runtime-build/reports/tests/testDebugUnitTest "$EVIDENCE_DIR/test-report" || true