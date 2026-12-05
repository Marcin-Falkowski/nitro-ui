set -euo pipefail
export EVIDENCE_DIR="${EVIDENCE_DIR:-$(pwd)/evidence}"
bun test packages/nitro-ui-cli/src/compilationCache.test.ts packages/bundler/test/iosBuildSettings.test.ts | tee "$EVIDENCE_DIR/test-output.txt"