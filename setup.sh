set -euo pipefail
bun install --frozen-lockfile >/dev/null
bun packages/nitro-ui-cli/src/cli.ts prepare >/dev/null
cd packages/nitro-ui-runtime/android