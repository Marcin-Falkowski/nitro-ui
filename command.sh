set -euxo pipefail
export EVIDENCE_DIR="${EVIDENCE_DIR:-$(pwd)/evidence}"
./gradlew :packages:nitro-ui-runtime:testDebugUnitTest --tests com.margelo.nitro.dev.DevSheetAppCompatThemeTest --stacktrace | tee "$EVIDENCE_DIR/devsheet-robolectric.log"