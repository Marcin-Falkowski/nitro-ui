set +e
set +o pipefail 2>/dev/null
EV="${EVIDENCE_DIR:-/tmp/evidence}"
mkdir -p "$EV"
ROOT=$(pwd)
cd apps/example/android
./gradlew :runtime:testDebugUnitTest --tests 'com.margelo.nitro.navigation.HeaderActionsTest' > "$EV/gradle.log" 2>&1
status=$?
cd "$ROOT"
echo "gradle exit: $status"
for f in $(find "$ROOT" /home/runner -path '*test-results*' -name 'TEST-com.margelo.nitro.navigation.HeaderActionsTest.xml' 2>/dev/null | sort -u); do cp "$f" "$EV/"; grep -oE '<testsuite [^>]*>|<testcase name="[^"]*"|<failure message="[^"]{0,400}' "$f"; done
grep -E '^e: |error:|FAILED|BUILD (SUCCESSFUL|FAILED)|What went wrong' -A3 "$EV/gradle.log" | head -60
echo '--- gradle log tail ---'
tail -30 "$EV/gradle.log"
exit $status