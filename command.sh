set -e
if [ -f gradlew ]; then chmod +x gradlew; fi
./gradlew :packages:nitro-ui-runtime:testDebugUnitTest --tests com.margelo.nitro.core.HybridAnimationFrameSchedulerTest --stacktrace --info
mkdir -p "$EVIDENCE_DIR"
find . -path '*test-results/testDebugUnitTest/*.xml' -exec cp {} "$EVIDENCE_DIR" \;