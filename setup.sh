set -euo pipefail
cd packages/nitro-ui-runtime
./gradlew testDebugUnitTest --no-daemon >/dev/null 2>&1 || true