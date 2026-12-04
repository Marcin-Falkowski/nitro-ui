set -euo pipefail
if [ -f .gitmodules ]; then git submodule update --init --recursive; fi
bun install
cd apps/example
bun run prepare-native
