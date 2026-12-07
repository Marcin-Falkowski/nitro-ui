set -euo pipefail
./gradlew testDebugUnitTest --tests com.margelo.nitroui.runtime.NitroActivityShaderWarmupTest | tee "$EVIDENCE_DIR/gradle-test.log"