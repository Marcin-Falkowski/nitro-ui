exec 1>&2
EV="${EVIDENCE_DIR:-/tmp/evidence}"; mkdir -p "$EV"
cd apps/example/android || { echo 'no android dir'; exit 2; }
timeout 2400 ./gradlew --console=plain :runtime:testDebugUnitTest --tests 'com.margelo.nitro.renderer.DeferredChildLayoutTest' --tests 'com.margelo.nitro.renderer.ScrollViewTest' -i > "$EV/gradle.log" 2>&1
rc=$?
echo "gradle exit=$rc"
grep -E '^e: |MOUNT|RESIZE|NESTED| FAILED| PASSED|AssertionError|tests completed|BUILD ' "$EV/gradle.log" | head -60
if [ $rc -ne 0 ]; then
  echo '--- What went wrong ---'
  grep -A15 'What went wrong' "$EV/gradle.log" | head -40
  echo '--- log tail ---'
  tail -30 "$EV/gradle.log"
fi
find .. -path '*test-results/testDebugUnitTest/TEST-*.xml' -exec cp {} "$EV"/ \; 2>/dev/null
for x in "$EV"/TEST-*.xml; do [ -f "$x" ] && grep -oE '<testsuite [^>]*' "$x" | grep -oE 'name="[^"]*"|tests="[0-9]+"|failures="[0-9]+"|errors="[0-9]+"' | tr '\n' ' '; echo; done
grep -hoE '<failure message="[^"]{0,300}' "$EV"/TEST-*.xml 2>/dev/null | head
exit $rc