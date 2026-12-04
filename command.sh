set -euo pipefail
bash tmp/monorepo-repro.sh
cd repro/apps/App
bun --bun ../../../packages/nitro-ui-cli/src/bin.js prepare > "$EVIDENCE_DIR/prepare.log" 2>&1
bun --bun ../../../packages/nitro-ui-cli/src/bin.js bundle --output out.js > "$EVIDENCE_DIR/bundle.log" 2>&1
if [ -f out.js ]; then echo "bundle wrote out.js"; fi