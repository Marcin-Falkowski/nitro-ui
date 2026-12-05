set -euo pipefail
mkdir -p "$EVIDENCE_DIR"
git submodule update --init --recursive >"$EVIDENCE_DIR/submodules.log" 2>&1 || true
bun install >"$EVIDENCE_DIR/bun-install.log" 2>&1
cd apps/example
bun ../packages/nitro-ui-cli/src/cli.ts prepare --root . >"$EVIDENCE_DIR/prepare.log" 2>&1
cd android
chmod +x gradlew
./gradlew :runtime:testDebugUnitTestClasses --stacktrace >"$EVIDENCE_DIR/test-classes.log" 2>&1