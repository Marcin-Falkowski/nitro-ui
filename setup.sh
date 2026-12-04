set -euo pipefail
cd apps/example
bun install --frozen-lockfile || bun install
bun run nitro-ui prepare
cd android
chmod +x gradlew
./gradlew -q :runtime:tasks >/dev/null
