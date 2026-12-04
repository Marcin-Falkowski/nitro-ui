set -e
mkdir -p "$EVIDENCE_DIR"
cd apps/example/android
chmod +x gradlew
./gradlew :runtime:testDebugUnitTest --tests com.margelo.nitro.core.HybridAnimationFrameSchedulerTest --stacktrace --info
find ../.nitro/runtime-build/test-results -name '*.xml' -exec cp {} "$EVIDENCE_DIR" \; 2>/dev/null || true
find . -path '*test-results/testDebugUnitTest/*.xml' -exec cp {} "$EVIDENCE_DIR" \; 2>/dev/null || true