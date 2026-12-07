set -euo pipefail
cd packages/nitro-ui-renderer
printf 'Gradle files discovered:\n'; cat "$EVIDENCE_DIR/gradle-files.txt"
printf '\nAndroid tree sample:\n'; cat "$EVIDENCE_DIR/android-files.txt"
./gradlew :runtime:testDebugUnitTest --tests com.margelo.nitro.renderer.SoftwareCanvasShadowSnapshotTest --stacktrace | tee "$EVIDENCE_DIR/test-output.txt"