set +e +o pipefail
EV="${EVIDENCE_DIR:-/tmp/evidence}"; mkdir -p "$EV"
S="$EV/summary.txt"; : > "$S"
ROOT=$(pwd)
cd apps/example/android || { echo 'no android dir'; exit 2; }
timeout 2400 ./gradlew --console=plain :runtime:testDebugUnitTest --tests 'com.margelo.nitro.renderer.DeferredChildLayoutTest' --tests 'com.margelo.nitro.renderer.ScrollViewTest' -i > "$EV/gradle.log" 2>&1
rc=$?
echo "gradle exit=$rc" >> "$S"
grep -E '^e: |MOUNT|RESIZE|NESTED| FAILED|AssertionError|tests completed|BUILD ' "$EV/gradle.log" | head -40 >> "$S"
if [ $rc -ne 0 ]; then
  echo '--- What went wrong ---' >> "$S"
  grep -A15 'What went wrong' "$EV/gradle.log" | head -40 >> "$S"
  echo '--- log tail ---' >> "$S"
  tail -25 "$EV/gradle.log" >> "$S"
fi
find "$ROOT" -path '*test-results/testDebugUnitTest/TEST-*.xml' -exec cp {} "$EV"/ \; 2>/dev/null
for x in "$EV"/TEST-*.xml; do [ -f "$x" ] || continue; grep -oE '<testsuite [^>]*' "$x" | grep -oE 'name="[^"]*"|tests="[0-9]+"|failures="[0-9]+"|errors="[0-9]+"' | tr '\n' ' ' >> "$S"; echo >> "$S"; done
grep -hoE '<failure message="[^"]{0,300}' "$EV"/TEST-*.xml 2>/dev/null | head -10 >> "$S"
cat "$S"
exit $rc