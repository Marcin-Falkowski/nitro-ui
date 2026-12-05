set -euo pipefail
mkdir -p "$EVIDENCE_DIR"
git submodule update --init --recursive >"$EVIDENCE_DIR/submodules.log" 2>&1 || true
bun install --ignore-scripts >"$EVIDENCE_DIR/bun-install.log" 2>&1
mkdir -p apps/example/ios
: > apps/example/ios/Package.swift
bun run packages/nitro-ui-cli/src/cli.ts prepare --root apps/example >"$EVIDENCE_DIR/prepare.log" 2>&1
cd apps/example/android
chmod +x gradlew
./gradlew :runtime:testDebugUnitTestClasses >"$EVIDENCE_DIR/test-classes.log" 2>&1