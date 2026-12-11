set +e
exec 2>&1
ROOT="$PWD"
EV="${EVIDENCE_DIR:-$ROOT/evidence}"
mkdir -p "$EV"
LOG="$EV/gradle.log"
echo "paths.properties: $(ls apps/example/.nitro/android/paths.properties 2>&1)"
code=0
(cd "$ROOT/apps/example/android" && ./gradlew --console=plain :runtime:testDebugUnitTest --tests 'com.margelo.nitro.renderer.HapticsTest' -i) > "$LOG" 2>&1 || code=$?
echo "gradle exit=$code"
find . -path '*test-results*' -name 'TEST-*HapticsTest.xml' -exec cp {} "$EV/" \; 2>/dev/null
find / -xdev -path '*runtime-build*test-results*' -name 'TEST-*HapticsTest.xml' -exec cp {} "$EV/" \; 2>/dev/null
grep -E '^e: |HAPTICS_|HapticsTest > |tests completed|FAILED|PASSED|BUILD (SUCCESSFUL|FAILED)|AssertionError|expected:|What went wrong|Unresolved reference' "$LOG" | head -40
if [ "$code" -ne 0 ]; then echo '--- log tail ---'; tail -40 "$LOG"; fi
ls "$EV"
exit $code