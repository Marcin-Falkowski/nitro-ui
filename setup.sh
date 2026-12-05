set -euo pipefail
bun install --frozen-lockfile >/dev/null
cd apps/example/android
./gradlew --no-daemon -p ../../packages/nitro-ui-runtime/android -PnitroUIConfigDirectory="$PWD/../../packages/nitro-ui-runtime/android/test-config" help >/dev/null