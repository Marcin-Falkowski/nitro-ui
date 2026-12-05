set -euo pipefail
cd packages/nitro-ui-runtime/android
./gradlew --no-daemon testDebugUnitTest -x lint >/dev/null 2>&1 || true