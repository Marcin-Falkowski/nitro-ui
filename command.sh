set -euxo pipefail
cd packages/nitro-ui-runtime/android
./gradlew testDebugUnitTest --tests com.margelo.nitro.renderer.ShaderWarmupTest --stacktrace | tee "$EVIDENCE_DIR/gradle-shaderwarmup-test.log"
