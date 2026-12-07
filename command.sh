mkdir -p "$EVIDENCE_DIR"
bun run typecheck > "$EVIDENCE_DIR/typecheck.log" 2>&1
code=$?
tail -n 80 "$EVIDENCE_DIR/typecheck.log"
exit $code