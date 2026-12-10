set -uo pipefail
cd apps/example/android
status=0
./gradlew :runtime:testDebugUnitTest --tests 'com.margelo.nitro.dev.ErrorNotificationTest' --console=plain > "$EVIDENCE_DIR/gradle.log" 2>&1 || status=$?
cd ../../..
echo "gradle exit: $status"
xml=$(find . -path ./node_modules -prune -o -name 'TEST-com.margelo.nitro.dev.ErrorNotificationTest.xml' -print | head -n 1)
if [ -n "$xml" ]; then
  cp "$xml" "$EVIDENCE_DIR/"
  grep -o '<testsuite [^>]*>' "$xml" | cut -c1-250
  grep -E '<testcase|<failure' "$xml" | cut -c1-300
  grep -E '^(barShownBeforePill|noBarUsesSystemInset|barAddedAfterPill|barGoneAfterPill):' "$xml"
else
  echo 'No test XML found'
  grep -E 'error:|e: |FAILED|What went wrong' -A3 "$EVIDENCE_DIR/gradle.log" | head -n 40
  tail -n 30 "$EVIDENCE_DIR/gradle.log"
fi
exit $status