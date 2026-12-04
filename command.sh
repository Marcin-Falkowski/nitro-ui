set -euo pipefail
cd repro/apps/App
bun --bun ../../../packages/nitro-ui-cli/src/bin.js prepare > "$EVIDENCE_DIR/prepare.log" 2>&1
bun --bun ../../../packages/nitro-ui-cli/src/bin.js bundle --output out.js > "$EVIDENCE_DIR/bundle.log" 2>&1
[ -f out.js ] && echo 'bundle wrote out.js'
