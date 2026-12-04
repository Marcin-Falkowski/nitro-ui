set -euo pipefail
cd apps/example/android
./gradlew :packages:nitro-ui-runtime:testDebugUnitTest --tests com.margelo.nitroui.runtime.HybridListViewScrollbarsTest --no-daemon | tee "$EVIDENCE_DIR/gradle-test.log"
find . -path '*test-results/testDebugUnitTest/*.xml' -exec cp {} "$EVIDENCE_DIR/" \;