EV="${EVIDENCE_DIR:-/tmp/evidence}"; mkdir -p "$EV"
cd apps/example/android
./gradlew :runtime:testDebugUnitTest --tests 'com.margelo.nitro.renderer.ParentFrameScrollRangeTest' --console=plain > "$EV/gradle.log" 2>&1
rc=$?
cd ../..
find . -name 'TEST-com.margelo.nitro.renderer.ParentFrameScrollRangeTest.xml' -exec cp {} "$EV/" \;
echo "gradle exit=$rc"
if ls "$EV"/TEST-*.xml >/dev/null 2>&1; then
  grep -h -E 'RESULT|testsuite |AssertionError|expected' "$EV"/TEST-*.xml | head -20
else
  grep -E 'error|FAILED|What went wrong' -A5 "$EV/gradle.log" | head -40
fi
exit $rc