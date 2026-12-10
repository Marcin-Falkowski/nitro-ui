set -e
mkdir -p "$EVIDENCE_DIR"
bun install --frozen-lockfile --ignore-scripts > "$EVIDENCE_DIR/install.log" 2>&1 || bun install --ignore-scripts > "$EVIDENCE_DIR/install2.log" 2>&1
bun run specs > "$EVIDENCE_DIR/specs.log" 2>&1 || echo 'specs failed (see specs.log)'
ls packages/nitro-ui-widgets/nitrogen/generated/shared/javascript 2>/dev/null | head -5 || true