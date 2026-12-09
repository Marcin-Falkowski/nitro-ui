set -uo pipefail
EV="${EVIDENCE_DIR:-$PWD/.review-evidence}"; mkdir -p "$EV"; EV=$(cd "$EV" && pwd)
if ! grep -q setRefreshControl packages/nitro-ui-renderer/android/src/main/java/com/margelo/nitro/renderer/HybridScrollView.kt; then rm packages/nitro-ui-runtime/android/src/test/java/com/margelo/nitro/renderer/ScrollViewRefreshProbeTest.kt; echo 'side=base (refresh probe removed: no setRefreshControl)'; else echo 'side=head'; fi
cd apps/example/android
./gradlew :runtime:testDebugUnitTest --tests 'com.margelo.nitro.renderer.ScrollView*' --console=plain > "$EV/gradle.log" 2>&1; status=$?
cd ../../..
find . -path '*test-results/testDebugUnitTest/*.xml' -exec cp {} "$EV/" \;
echo "gradle exit=$status"
grep -E 'BUILD (SUCCESSFUL|FAILED)|tests completed|> .*FAILED|error:|^e: ' "$EV/gradle.log" | head -30
for f in "$EV"/TEST-*.xml; do [ -f "$f" ] && grep -o '<testsuite name="[^"]*" tests="[0-9]*" skipped="[0-9]*" failures="[0-9]*" errors="[0-9]*"' "$f"; done
grep -h -o '<testcase name="[^"]*"' "$EV"/TEST-*.xml 2>/dev/null
echo '--- failures ---'
grep -h -A2 '<failure' "$EV"/TEST-*.xml 2>/dev/null | cut -c1-300 | head -40
grep -h 'NESTED_PROBE' "$EV"/TEST-*.xml "$EV/gradle.log" 2>/dev/null | head -4
exit $status