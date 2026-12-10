set -e
mkdir -p "$EVIDENCE_DIR"
bun install --frozen-lockfile --ignore-scripts > "$EVIDENCE_DIR/install.log" 2>&1 || bun install --ignore-scripts > "$EVIDENCE_DIR/install2.log" 2>&1
bun run specs > "$EVIDENCE_DIR/specs.log" 2>&1 || echo 'specs failed (see specs.log)'
cat packages/nitro-links/nitro.json | head -20
ls packages/nitro-ui-glass | head -20