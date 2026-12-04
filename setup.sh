git submodule update --init --recursive
bun install --frozen-lockfile --ignore-scripts
cd apps/example
bun x nitro-ui prepare android
