set -euo pipefail
cd packages/nitro-ui-runtime
./gradlew testDebugUnitTest --tests com.margelo.nitroui.runtime.HybridListViewScrollbarsTest --no-daemon | tee "$EVIDENCE_DIR/gradle-test.log"
find . -path '*test-results/testDebugUnitTest/*.xml' -exec cp {} "$EVIDENCE_DIR/" \;