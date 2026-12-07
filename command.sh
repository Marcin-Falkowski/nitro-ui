set -euxo pipefail
./gradlew testDebugUnitTest --tests com.margelo.nitroui.runtime.ShaderWarmupStartTest | tee "$EVIDENCE_DIR/shader-warmup-start-test.log"