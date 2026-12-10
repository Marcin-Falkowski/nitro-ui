set +e
cd packages/nitro-ui-cli || exit 2
bun test ./src/widgetsExtension.test.ts --timeout 180000 > "$EVIDENCE_DIR/test.log" 2>&1
code=$?
echo "bun test exit=$code"
wc -l "$EVIDENCE_DIR/test.log"
grep -vE '^\s+at ' "$EVIDENCE_DIR/test.log" | tail -100
exit $code