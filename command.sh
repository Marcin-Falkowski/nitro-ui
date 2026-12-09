mkdir -p "$EVIDENCE_DIR"
ROOT=$(pwd)
(cd apps/example/android && ./gradlew :runtime:testDebugUnitTest --tests 'com.margelo.nitro.navigation.HeaderActionsTest' > "$EVIDENCE_DIR/gradle.log" 2>&1)
status=$?
for f in $(find "$ROOT" -path '*test-results*' -name 'TEST-com.margelo.nitro.navigation.HeaderActionsTest.xml' 2>/dev/null); do cp "$f" "$EVIDENCE_DIR/"; grep -oE '<testsuite [^>]*>|<testcase name="[^"]*"|<failure message="[^"]{0,400}' "$f"; done
echo "gradle exit: $status"
grep -E 'error:|e: |FAILED|BUILD|What went wrong' -A2 "$EVIDENCE_DIR/gradle.log" | head -40
exit $status