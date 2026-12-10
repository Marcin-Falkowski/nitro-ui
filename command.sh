mkdir -p "$EVIDENCE_DIR"
cd apps/example/android
set +e
./gradlew :runtime:testDebugUnitTest --tests 'com.margelo.nitro.renderer.HapticsTest' --console=plain > "$EVIDENCE_DIR/gradle.log" 2>&1
status=$?
cd ../../..
find . -name 'TEST-com.margelo.nitro.renderer.HapticsTest.xml' -not -path '*/node_modules/*' -exec cp {} "$EVIDENCE_DIR/" \;
if ls "$EVIDENCE_DIR"/TEST-*.xml >/dev/null 2>&1; then
  grep -o '<testsuite [^>]*>' "$EVIDENCE_DIR"/TEST-*.xml
  grep -h 'HAPTIC ' "$EVIDENCE_DIR"/TEST-*.xml
  grep -h -A3 '<failure' "$EVIDENCE_DIR"/TEST-*.xml | head -40
else
  echo 'No test XML produced'; grep -E 'error:|e: |FAILED|BUILD|What went wrong' -A2 "$EVIDENCE_DIR/gradle.log" | head -40
fi
echo "gradle exit=$status"
exit $status