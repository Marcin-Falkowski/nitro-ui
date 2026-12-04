set -euo pipefail
export EVIDENCE_DIR=${EVIDENCE_DIR:-$(pwd)/evidence}
cd packages/nitro-ui-renderer
bunx tsc --noEmit --jsx react-jsx --moduleResolution bundler --module preserve --target es2022 --lib es2022,dom --types react --skipLibCheck textinput-api-head.test.ts >"$EVIDENCE_DIR/textinput-api-typecheck.log" 2>&1 || { tail -n 60 "$EVIDENCE_DIR/textinput-api-typecheck.log"; exit 1; }