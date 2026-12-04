set -euo pipefail
bun test packages/bundler/test/templateTsconfigMonorepo.test.ts 2>&1 | tee "$EVIDENCE_DIR/test.log"