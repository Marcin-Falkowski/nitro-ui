set +e +o pipefail
EV="${EVIDENCE_DIR:-/tmp/evidence}"; mkdir -p "$EV"
S="$EV/summary.txt"; : > "$S"
ROOT=$(pwd)
cd apps/example/android || { echo 'no android dir'; exit 2; }
rc=1
for attempt in 1 2 3 4; do
  timeout 2400 ./gradlew --console=plain --init-script "$ROOT/scripts/android/maven-central-mirror.init.gradle" -Dorg.gradle.internal.repository.max.retries=10 -Dorg.gradle.internal.repository.initial.backoff=3000 -Dorg.gradle.internal.http.connectionTimeout=120000 -Dorg.gradle.internal.http.socketTimeout=120000 :runtime:testDebugUnitTest --tests 'com.margelo.nitro.renderer.DeferredChildLayoutTest' --tests 'com.margelo.nitro.renderer.ScrollViewTest' -i > "$EV/gradle.log" 2>&1
  rc=$?
  echo "attempt $attempt gradle exit=$rc" >> "$S"
  if [ $rc -eq 0 ] || ! grep -q 'status code 429' "$EV/gradle.log"; then break; fi
  cp "$EV/gradle.log" "$EV/gradle-attempt$attempt.log"
  sleep 90
done
grep -E '^e: |MOUNT|RESIZE|NESTED| FAILED|AssertionError|tests completed|BUILD ' "$EV/gradle.log" | head -40 >> "$S"
if [ $rc -ne 0 ]; then
  echo '--- What went wrong ---' >> "$S"
  grep -A12 'What went wrong' "$EV/gradle.log" | head -30 >> "$S"
fi
find "$ROOT" -path '*test-results/testDebugUnitTest/TEST-*.xml' -exec cp {} "$EV"/ \; 2>/dev/null
for x in "$EV"/TEST-*.xml; do [ -f "$x" ] || continue; grep -oE '<testsuite [^>]*' "$x" | grep -oE 'name="[^"]*"|tests="[0-9]+"|failures="[0-9]+"|errors="[0-9]+"' | tr '\n' ' ' >> "$S"; echo >> "$S"; done
grep -hoE '<failure message="[^"]{0,300}' "$EV"/TEST-*.xml 2>/dev/null | head -10 >> "$S"
cat "$S"
exit $rc