set -euo pipefail
bun test packages/bundler/test/templateTsconfigMonorepo.test.ts > "$EVIDENCE_DIR/test.log" 2>&1