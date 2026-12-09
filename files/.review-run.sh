#!/usr/bin/env bash
set -uo pipefail
exec 2>&1
ROOT=$(pwd)
EV="${EVIDENCE_DIR:-$ROOT/.review-evidence}"; mkdir -p "$EV"; EV=$(cd "$EV" && pwd)
PROBE=packages/nitro-ui-runtime/android/src/test/java/com/margelo/nitro/renderer/ScrollViewRefreshProbeTest.kt
if grep -q setRefreshControl packages/nitro-ui-renderer/android/src/main/java/com/margelo/nitro/renderer/HybridScrollView.kt; then
  echo 'side=head'
else
  rm -f "$PROBE"; echo 'side=base (probe removed: no setRefreshControl)'
fi
cd apps/example/android || { echo 'cd failed'; exit 2; }
status=1
for attempt in 1 2 3; do
  timeout 2400 ./gradlew :runtime:testDebugUnitTest --tests 'com.margelo.nitro.renderer.ScrollView*' --console=plain --stacktrace > "$EV/gradle.log" 2>&1
  status=$?
  if [ "$status" -ne 0 ] && grep -q 'status code 429' "$EV/gradle.log"; then echo "attempt $attempt hit HTTP 429, retrying"; sleep 90; continue; fi
  break
done
cd "$ROOT"
echo "gradle exit=$status"
find . -path '*test-results/testDebugUnitTest/*.xml' -exec cp {} "$EV/" \; 2>/dev/null
grep -E 'BUILD (SUCCESSFUL|FAILED)|tests completed|> .*FAILED|^e: |What went wrong' -A2 "$EV/gradle.log" | head -40
for f in "$EV"/TEST-*.xml; do [ -f "$f" ] && grep -o '<testsuite name="[^"]*" tests="[0-9]*" skipped="[0-9]*" failures="[0-9]*" errors="[0-9]*"' "$f"; done
echo '--- failures ---'
grep -h -A2 '<failure' "$EV"/TEST-*.xml 2>/dev/null | cut -c1-300 | head -30
echo '--- probe output ---'
grep -h 'REFRESH_PROBE' "$EV"/TEST-*.xml 2>/dev/null | head -10
if [ "$status" -ne 0 ] && ! ls "$EV"/TEST-*.xml >/dev/null 2>&1; then echo '--- gradle log tail ---'; grep -E 'What went wrong|Caused by|^e: ' "$EV/gradle.log" | head -20 | cut -c1-300; fi
exit $status
