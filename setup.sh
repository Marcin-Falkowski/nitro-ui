set -euo pipefail
bun install --frozen-lockfile >/dev/null
cd packages/nitro-ui-runtime/android
../../nitro-ui-cli/src/cli.ts prepare >/dev/null || bun ../../nitro-ui-cli/src/cli.ts prepare >/dev/null