set -euo pipefail
bun install --frozen-lockfile >/dev/null
cd packages/nitro-ui-runtime/android
bun ../../nitro-ui-cli/src/bin.js prepare >/dev/null