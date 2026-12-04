set -euo pipefail
git submodule update --init --recursive
bun install --frozen-lockfile --ignore-scripts
if [ ! -f packages/nitro-ui-cli/native/nitro-core/Package.swift ]; then
  mkdir -p packages/nitro-ui-cli/native/nitro-core
  cp packages/nitro-ui-cli/templates/module/Package.swift packages/nitro-ui-cli/native/nitro-core/Package.swift
fi
cd apps/example
bun x nitro-ui prepare android
