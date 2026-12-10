mkdir -p "$EVIDENCE_DIR"
rc=0
for t in packages/nitro-ui-swiftui:test/link.test.ts packages/nitro-ui-widgets:test/urls.test.ts packages/nitro-links:test/linking.test.ts packages/nitro-ui-cli:test/urlScheme.test.ts; do
  dir=${t%%:*}; file=${t#*:}; name=$(basename "$file" .test.ts)
  (cd "$dir" && bun test "./$file" --reporter=junit --reporter-outfile="$EVIDENCE_DIR/$name.xml") > "$EVIDENCE_DIR/$name.log" 2>&1 || rc=1
  echo "== $name"; tail -n 30 "$EVIDENCE_DIR/$name.log"
done
exit $rc