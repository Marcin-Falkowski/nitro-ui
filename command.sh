set -euo pipefail
cd apps/example
cat > local.properties <<EOF
sdk.dir=$ANDROID_HOME
EOF
./gradlew :runtime:testDebugUnitTest --tests com.margelo.nitro.renderer.HybridTextInputThemeColorTest --stacktrace --no-daemon | tee "$EVIDENCE_DIR/hybrid-textinput-theme-color.log"