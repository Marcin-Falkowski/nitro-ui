set -o pipefail
mkdir -p "$EVIDENCE_DIR"
cd apps/example/android
./gradlew :runtime:testDebugUnitTest --tests 'com.margelo.nitro.renderer.HapticsTest' -i > "$EVIDENCE_DIR/gradle.log" 2>&1; code=$?
cd ../../..
find . -path '*test-results*' -name 'TEST-*HapticsTest.xml' -exec cp {} "$EVIDENCE_DIR/" \; 2>/dev/null
grep -E 'HAPTICS_|HapticsTest > |tests completed|FAILED|BUILD (SUCCESSFUL|FAILED)|AssertionError|expected' "$EVIDENCE_DIR/gradle.log" | head -40
ls "$EVIDENCE_DIR"
exit $code