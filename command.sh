set -euo pipefail
bash tmp/monorepo-repro.sh
cd repro/apps/App
bun x tsc --noEmit > "$EVIDENCE_DIR/tsc.log" 2>&1 || true
bun --bun ../../../packages/nitro-ui-cli/src/bin.js bundle --output out.js > "$EVIDENCE_DIR/bundle.log" 2>&1