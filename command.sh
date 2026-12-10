EV="${EVIDENCE_DIR:-/tmp/evidence}"; mkdir -p "$EV"
ROOT=$(pwd)
cd apps/example/android
set +e
rc=1
for attempt in 1 2 3 4; do
  find "$ROOT" -name 'TEST-com.margelo.nitro.renderer.ParentFrameScrollRangeTest.xml' -not -path '*/.review-evidence/*' -delete 2>/dev/null
  ./gradlew :runtime:testDebugUnitTest --tests 'com.margelo.nitro.renderer.ParentFrameScrollRangeTest' --console=plain > "$EV/gradle-$attempt.log" 2>&1
  rc=$?
  if find "$ROOT" -name 'TEST-com.margelo.nitro.renderer.ParentFrameScrollRangeTest.xml' -not -path '*/.review-evidence/*' | grep -q .; then break; fi
  if grep -q -E '429|Too Many Requests|Could not GET|Could not download' "$EV/gradle-$attempt.log"; then
    echo "attempt $attempt: dependency download failed, retrying"; sleep $((attempt * 45))
  else
    break
  fi
done
cd "$ROOT"
find . -name 'TEST-com.margelo.nitro.renderer.ParentFrameScrollRangeTest.xml' -not -path './.review-evidence/*' -exec cp {} "$EV/" \;
echo "gradle exit=$rc attempts=$attempt"
if ls "$EV"/TEST-*.xml >/dev/null 2>&1; then
  grep -h -E 'RESULT|testsuite |AssertionError|expected' "$EV"/TEST-*.xml | head -20
else
  grep -E 'error|FAILED|What went wrong' -A5 "$EV/gradle-$attempt.log" | head -40
fi
exit $rc