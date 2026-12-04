set -euo pipefail
mkdir -p "$EVIDENCE_DIR"
bun run --cwd packages/nitro-ui-navigation typecheck >"$EVIDENCE_DIR/navigation-typecheck.log" 2>&1
bun x tsc --noEmit -p apps/example/tsconfig.json >"$EVIDENCE_DIR/example-typecheck.log" 2>&1
printf 'navigation typecheck ok\nexample typecheck ok\n'