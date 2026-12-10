set -e
mkdir -p "$EVIDENCE_DIR"
bun --version
bun install --frozen-lockfile --ignore-scripts > "$EVIDENCE_DIR/install.log" 2>&1 || bun install --ignore-scripts > "$EVIDENCE_DIR/install2.log" 2>&1
bun run specs > "$EVIDENCE_DIR/specs.log" 2>&1 || echo 'specs failed (see specs.log)'
ls -la apps/widgets-example/node_modules 2>/dev/null | head -20 || echo 'no app node_modules'
ls node_modules | grep -E '^nitro' | head -30 || true