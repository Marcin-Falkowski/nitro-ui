set -euo pipefail
bun install --frozen-lockfile >/dev/null
cd packages/nitro-ui-runtime/android
./gradlew --no-daemon -PnitroUIConfigDirectory="$PWD/test-config" help >/dev/null