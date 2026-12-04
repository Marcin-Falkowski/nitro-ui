cd apps/example/android && ./gradlew --no-daemon :runtime:testDebugUnitTest --tests 'com.margelo.nitro.renderer.GestureRecognizerLocationTest' --stacktrace | tee "$EVIDENCE_DIR/gradle-test.log"
status=${PIPESTATUS[0]}
mkdir -p "$EVIDENCE_DIR/test-results"
find ../.nitro/android/runtime-build/test-results -type f \( -name '*.xml' -o -name '*.html' \) -exec cp --parents {} "$EVIDENCE_DIR/test-results" \; 2>/dev/null || true
exit $status