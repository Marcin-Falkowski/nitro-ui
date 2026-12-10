#!/usr/bin/env bash
set +e
E="${EVIDENCE_DIR:-$PWD/.review-evidence}"
mkdir -p "$E"
ROOT="$PWD"
say() { echo "$@"; }
clean() { tr -d '\000' < "$1"; }
run_gradle() {
  local log="$1"
  ( cd "$ROOT/apps/example/android" && ./gradlew :runtime:testDebugUnitTest \
      --tests 'com.margelo.nitro.renderer.ScrollViewTest' \
      --tests 'com.margelo.nitro.renderer.ScrollViewFrameDeferralTest' \
      --console=plain --no-daemon > "$log" 2>&1 )
}
rc=1
for attempt in 1 2 3; do
  log="$E/gradle-$attempt.log"
  run_gradle "$log"; rc=$?
  say "attempt $attempt gradle exit=$rc"
  [ $rc -eq 0 ] && break
  if clean "$log" | grep -qE 'Could not (GET|HEAD|download|resolve|get)|HttpResourceAccessor|Read timed out|Connection reset|status code (4|5)[0-9][0-9]'; then
    say "download failure on attempt $attempt"
    clean "$log" | grep -E 'Could not (GET|HEAD|download|resolve)|status code' | sort -u | head -8 | cut -c1-300
    if [ $attempt -eq 1 ]; then
      say 'removing Maven Central mirror init script for the retry'
      rm -f "${GRADLE_USER_HOME:-$HOME/.gradle}/init.d/maven-central-mirror.init.gradle"
    fi
    sleep 20
    continue
  fi
  break
done
found=0
for f in $(find "$ROOT/apps" "$ROOT/packages" -name 'TEST-*ScrollView*.xml' 2>/dev/null); do
  found=1
  cp "$f" "$E/"
  grep -E '<testsuite|<testcase|<failure|T[1-4] ' "$f" | cut -c1-600
done
say "xml found=$found"
if [ $rc -ne 0 ]; then
  say '--- errors ---'
  clean "$log" | grep -E '^e: |error:|FAILED|Caused by' | sort -u | head -30 | cut -c1-400
  say '--- what went wrong ---'
  clean "$log" | grep -A15 'What went wrong' | grep -v '^\s*at ' | head -60 | cut -c1-400
  say '--- tail ---'
  clean "$log" | grep -v '^\s*at ' | tail -15 | cut -c1-300
fi
exit $rc
