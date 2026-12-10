mkdir -p "$EVIDENCE_DIR"
cd apps/example/android
rc=0
./gradlew --no-daemon --stacktrace :runtime:testDebugUnitTest --tests 'com.margelo.nitro.renderer.ViewStateLayoutPass*' > "$EVIDENCE_DIR/gradle.log" 2>&1 || rc=$?
cd ../../..
find . -name 'TEST-*ViewStateLayoutPass*.xml' -not -path '*/node_modules/*' -exec cp {} "$EVIDENCE_DIR/" \; 2>/dev/null || true
for f in "$EVIDENCE_DIR"/TEST-*.xml; do if [ -f "$f" ]; then grep -h -oE '<testsuite [^>]*>|<testcase name="[^"]*"|<failure message="[^"]{0,240}' "$f" || true; fi; done
echo '--- what went wrong ---'
grep -A12 'What went wrong' "$EVIDENCE_DIR/gradle.log" | head -40 || true
echo '--- errors ---'
grep -E '^e: |error:|FAILED|BUILD (SUCCESSFUL|FAILED)|tests completed' "$EVIDENCE_DIR/gradle.log" | head -40 || true
echo '--- tail ---'
tail -25 "$EVIDENCE_DIR/gradle.log" || true
echo "gradle exit: $rc"
exit $rc