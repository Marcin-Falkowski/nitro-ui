exec 2>&1
ROOT="$PWD"
EV="${EVIDENCE_DIR:-$ROOT/evidence}"
mkdir -p "$EV"
echo "evidence dir: $EV"
LOG="$EV/gradle.log"
cd "$ROOT/apps/example/android" || { echo 'cd failed'; exit 2; }
./gradlew --console=plain :runtime:testDebugUnitTest --tests 'com.margelo.nitro.renderer.HapticsTest' -i > "$LOG" 2>&1
code=$?
cd "$ROOT"
echo "gradle exit=$code"
find . -path '*test-results*' -name 'TEST-*HapticsTest.xml' -exec cp {} "$EV/" \; 2>/dev/null
grep -E '^e: |HAPTICS_|HapticsTest > |tests completed|FAILED|BUILD (SUCCESSFUL|FAILED)|AssertionError|expected:|What went wrong' "$LOG" | head -40
if [ "$code" -ne 0 ]; then echo '--- log tail ---'; tail -30 "$LOG"; fi
ls "$EV"
exit $code