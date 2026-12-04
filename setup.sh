set -euo pipefail
export EVIDENCE_DIR="${EVIDENCE_DIR:-$(pwd)/evidence}"
mkdir -p "$EVIDENCE_DIR"
bun install >"$EVIDENCE_DIR/bun-install.log" 2>&1
bun run nitro-ui prepare --directory packages/nitro-ui-runtime/android --include nitro-ui-runtime >"$EVIDENCE_DIR/prepare.log" 2>&1