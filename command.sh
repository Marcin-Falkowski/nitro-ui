mkdir -p "$EVIDENCE_DIR"
cd apps/example/android
./gradlew :runtime:testDebugUnitTest --tests 'com.margelo.nitro.renderer.ZeroAreaChildTest' --no-daemon --console=plain > "$EVIDENCE_DIR/gradle.log" 2>&1
status=$?
cd ../../..
find . -path ./node_modules -prune -o -path '*test-results*' -name 'TEST-*ZeroAreaChildTest*.xml' -print -exec cp {} "$EVIDENCE_DIR/" \;
echo "gradle exit=$status"
grep -E 'FAILED|PASSED|BUILD|error:|e: |What went wrong' -A2 "$EVIDENCE_DIR/gradle.log" | head -n 50
for f in "$EVIDENCE_DIR"/TEST-*.xml; do [ -f "$f" ] && grep -E '<testsuite|<testcase|<failure|ZERO_AREA' "$f" | cut -c1-400; done
exit $status