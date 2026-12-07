set -euxo pipefail
bun install --frozen-lockfile
cd apps/example
bun run nitro-ui prepare
cd ../../packages/nitro-ui-runtime/android