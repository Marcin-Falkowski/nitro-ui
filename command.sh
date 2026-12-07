set -euo pipefail
cd packages/nitro-ui-runtime/android
./gradlew testDebugUnitTest --tests com.margelo.nitro.core.HybridLinkingIntentPersistenceTest | tee "$EVIDENCE_DIR/test.log"
cp -R build/test-results/testDebugUnitTest "$EVIDENCE_DIR/test-results"
cp -R build/reports/tests/testDebugUnitTest "$EVIDENCE_DIR/test-report"