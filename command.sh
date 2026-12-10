exec 2>&1
echo CMD_START
repo=$(pwd)
prog=/tmp/frameorder-progress.log
: > "$prog"
cd apps/example/android || { echo CD_FAILED; exit 2; }
overall=0
for t in scrollRangeFollowsRowsAddedWhileTheParentGetsANewFrame textBelowAScrollViewIsNotMeasuredAtZeroWidth; do
  echo "=== $t" >> "$prog"
  echo "RUN $t $(date +%T)"
  if [ "$t" = scrollRangeFollowsRowsAddedWhileTheParentGetsANewFrame ]; then limit=360; else limit=150; fi
  ./gradlew :runtime:testDebugUnitTest --tests "com.margelo.nitro.renderer.ScrollViewFrameOrderTest.$t" --console=plain > "$EVIDENCE_DIR/gradle-$t.log" 2>&1 &
  pid=$!
  waited=0
  while kill -0 $pid 2>/dev/null && [ $waited -lt $limit ]; do sleep 5; waited=$((waited+5)); done
  if kill -0 $pid 2>/dev/null; then
    echo "TIMEOUT $t after ${waited}s"
    for jp in $(jps -l 2>/dev/null | grep -E 'GradleWorkerMain|Gradle Test Executor' | awk '{print $1}'); do
      jstack $jp > "$EVIDENCE_DIR/jstack-$t-$jp.txt" 2>&1
      grep -A25 -E '^"(Test worker|main)' "$EVIDENCE_DIR/jstack-$t-$jp.txt" | grep -E 'at com\.margelo|at android\.(view|widget|text)' | head -15
    done
    kill $pid 2>/dev/null; ./gradlew --stop >/dev/null 2>&1; pkill -f GradleWorkerMain 2>/dev/null
    status=124
  else
    wait $pid; status=$?
  fi
  echo "GRADLE_EXIT $t=$status"
  [ $status -ne 0 ] && overall=1
  grep -E 'FAILED|BUILD (SUCCESSFUL|FAILED)|^e: |What went wrong' -A3 "$EVIDENCE_DIR/gradle-$t.log" | head -12 || true
  for f in $(find "$repo" -path '*test-results*' -name '*ScrollViewFrameOrderTest*.xml' 2>/dev/null); do cp "$f" "$EVIDENCE_DIR/$t-$(basename $f)"; grep -oE '<testcase name="[^"]*"|<failure message="[^"]{0,240}' "$f" || true; rm -f "$f"; done
  if [ $status -ne 0 ] && [ $status -ne 124 ] && ! ls "$EVIDENCE_DIR"/$t-*.xml >/dev/null 2>&1; then echo '--- gradle log tail ---'; grep -vE '^\s+at ' "$EVIDENCE_DIR/gradle-$t.log" | tail -20; fi
  echo '--- progress ---'
  grep -E '===|FRAMEORDER|T[12] |onMeasure #' "$prog" | sed -E 's/^[0-9]+ //' | tail -20
  : > "$prog"
done
exit $overall