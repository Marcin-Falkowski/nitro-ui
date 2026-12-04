set -euo pipefail
export EVIDENCE_DIR=${EVIDENCE_DIR:-$(pwd)/evidence}
cd packages/nitro-ui-renderer
bunx tsc --noEmit --project tsconfig.json >"$EVIDENCE_DIR/textinput-api-typecheck.log" 2>&1 || { tail -n 80 "$EVIDENCE_DIR/textinput-api-typecheck.log"; exit 1; }