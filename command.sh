exec 2>&1
echo CMD_START
export FRAMEORDER_LOG="$EVIDENCE_DIR/frameorder-progress.log"
: > "$FRAMEORDER_LOG"
report() { echo '--- progress ---'; grep -E 'FRAMEORDER|T[12] |onMeasure #|setup|teardown' "$FRAMEORDER_LOG" | tail -24; }
trap 'echo TRAPPED; report' TERM INT
repo=$(pwd)
cd apps/example/android || { echo CD_FAILED; exit 2; }
set +e
timeout -k 20 900 ./gradlew :runtime:testDebugUnitTest --tests 'com.margelo.nitro.renderer.ScrollViewFrameOrderTest' --console=plain > "$EVIDENCE_DIR/gradle.log" 2>&1
status=$?
echo "GRADLE_EXIT=$status"
grep -E 'BUILD (SUCCESSFUL|FAILED)|^e: |What went wrong' -A3 "$EVIDENCE_DIR/gradle.log" | head -12
for f in $(find "$repo" -path '*test-results*' -name '*ScrollViewFrameOrderTest*.xml' 2>/dev/null); do cp "$f" "$EVIDENCE_DIR/"; grep -oE '<testcase name="[^"]*"|<failure message="[^"]{0,240}' "$f"; done
report
exit $status