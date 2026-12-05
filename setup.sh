set -euo pipefail
bun install --ignore-scripts >/dev/null
mkdir -p apps/example/ios
: > apps/example/ios/Package.swift
bun run packages/nitro-ui-cli/src/cli.ts prepare --root apps/example >/dev/null
cd apps/example/android
chmod +x gradlew
./gradlew :runtime:testDebugUnitTestClasses >/dev/null