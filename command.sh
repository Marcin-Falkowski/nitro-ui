set -euxo pipefail
export EVIDENCE_DIR="${EVIDENCE_DIR:-$(pwd)/.review-evidence}"
cd apps/example/android
./gradlew --no-daemon --refresh-dependencies :runtime:testDebugUnitTest --tests com.margelo.nitro.dev.DevSheetAppCompatThemeTest --stacktrace | tee "$EVIDENCE_DIR/devsheet-robolectric.log"
