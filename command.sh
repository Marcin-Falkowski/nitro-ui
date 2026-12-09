set -o pipefail
status=0
cd packages/bundler
bun test test/clientRuntime.test.ts test/extraDevGraph.test.ts 2>&1 | tee "$EVIDENCE_DIR/bundler-tests.log" | tail -n 60 || status=1
echo '--- bundler typecheck'
bun run typecheck > "$EVIDENCE_DIR/bundler-typecheck.log" 2>&1; tc=$?; echo "bundler typecheck exit $tc"; tail -n 20 "$EVIDENCE_DIR/bundler-typecheck.log"; [ $tc -eq 0 ] || status=1
echo '--- runtime typecheck'
(cd ../nitro-ui-runtime && bun run typecheck) > "$EVIDENCE_DIR/runtime-typecheck.log" 2>&1; tr=$?; echo "runtime typecheck exit $tr"; tail -n 20 "$EVIDENCE_DIR/runtime-typecheck.log"; [ $tr -eq 0 ] || status=1
echo '--- devClient (hermes compile, informational)'
timeout 600 bun test test/devClient.test.ts > "$EVIDENCE_DIR/devClient.log" 2>&1; echo "devClient exit $?"; tail -n 15 "$EVIDENCE_DIR/devClient.log"
exit $status