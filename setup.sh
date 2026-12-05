set -euo pipefail
mkdir -p "$EVIDENCE_DIR"
git submodule update --init --recursive >"$EVIDENCE_DIR/submodules.log" 2>&1 || true
bun install >"$EVIDENCE_DIR/bun-install.log" 2>&1
cd packages/nitro-ui-runtime/android
../src/cli.ts >/dev/null 2>&1 || true
cd ../../..
bun packages/nitro-ui-cli/src/cli.ts prepare --root . >"$EVIDENCE_DIR/prepare.log" 2>&1
cd packages/nitro-ui-runtime/android
chmod +x gradlew || true
./gradlew testDebugUnitTestClasses --stacktrace >"$EVIDENCE_DIR/test-classes.log" 2>&1