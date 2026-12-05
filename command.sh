set -euo pipefail
mkdir -p "$EVIDENCE_DIR"
bun test packages/nitro-ui-runtime/src/reactHostTask.test.ts packages/bundler/test/schedulerInjection.test.ts | tee "$EVIDENCE_DIR/tests.log"