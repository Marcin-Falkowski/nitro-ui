set +e
EV="${EVIDENCE_DIR:-/tmp/evidence}"
mkdir -p "$EV"
ROOT=$(pwd)
PJ=$(find "$ROOT/apps/example/.nitro" -maxdepth 3 -name packages.json | head -1)
CFG=$(dirname "$PJ")
echo "config dir: $CFG"
mkdir -p "$CFG/runtime-build/robolectric-sdk"
cp /tmp/robo-sdk/*.jar "$CFG/runtime-build/robolectric-sdk/"
ls "$CFG/runtime-build/robolectric-sdk"
cd apps/example/android
status=1
for attempt in 1 2 3; do
  ./gradlew :runtime:testDebugUnitTest -x :runtime:prepareRobolectricSdk --tests 'com.margelo.nitro.navigation.HeaderActionsTest' > "$EV/gradle-$attempt.log" 2>&1
  status=$?
  cp "$EV/gradle-$attempt.log" "$EV/gradle.log"
  echo "attempt $attempt gradle exit: $status"
  if [ $status -eq 0 ]; then break; fi
  if grep -qE 'status code 429|Could not download|Could not GET|Could not resolve' "$EV/gradle.log"; then sleep 60; continue; fi
  break
done
cd "$ROOT"
for f in $(find "$ROOT" "$CFG" -path '*test-results*' -name 'TEST-com.margelo.nitro.navigation.HeaderActionsTest.xml' 2>/dev/null | sort -u); do cp "$f" "$EV/"; grep -oE '<testsuite [^>]*>|<testcase name="[^"]*"|<failure message="[^"]{0,500}' "$f"; done
grep -E '^e: |FAILED|BUILD (SUCCESSFUL|FAILED)|What went wrong|status code' -A3 "$EV/gradle.log" | head -50
echo '--- gradle log tail ---'
tail -25 "$EV/gradle.log"
exit $status