mkdir -p "$EVIDENCE_DIR"
cd apps/example/android
./gradlew :runtime:testDebugUnitTest --tests '*ViewStateLayoutPass*' > "$EVIDENCE_DIR/gradle.log" 2>&1
rc=$?
cd ../../..
find apps packages -name 'TEST-*ViewStateLayoutPass*.xml' -not -path '*/node_modules/*' -exec cp {} "$EVIDENCE_DIR/" \; 2>/dev/null
for f in "$EVIDENCE_DIR"/TEST-*.xml; do [ -f "$f" ] && grep -h -oE '<testsuite [^>]*>|<testcase name="[^"]*"|<failure message="[^"]{0,200}' "$f"; done
grep -E 'FAILED|BUILD|tests completed|error:' "$EVIDENCE_DIR/gradle.log" | head -40
echo "gradle exit: $rc"
exit $rc