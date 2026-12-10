#!/usr/bin/env bash
set +e
E="${EVIDENCE_DIR:-/tmp/evidence}"
mkdir -p "$E"
ROOT="$PWD"
say() { echo "$@"; echo "$@" >&2; }
say "root=$ROOT evidence=$E"
say "paths.properties: $(cat apps/example/.nitro/android/paths.properties 2>&1 | tr '\n' ' ' | cut -c1-400)"
cd "$ROOT/apps/example/android" || { say 'no android dir'; exit 2; }
./gradlew :runtime:testDebugUnitTest --tests 'com.margelo.nitro.renderer.ScrollViewTest' --tests 'com.margelo.nitro.renderer.ScrollViewFrameDeferralTest' --console=plain --stacktrace > "$E/gradle.log" 2>&1
rc=$?
cd "$ROOT"
say "gradle exit=$rc"
found=0
for f in $(find "$ROOT/apps" "$ROOT/packages" "$ROOT/.nitro" -name 'TEST-*ScrollView*.xml' 2>/dev/null); do
  found=1
  cp "$f" "$E/"
  grep -E '<testsuite|<testcase|<failure|T[1-4] ' "$f" | cut -c1-500 | tee /dev/stderr
done
say "xml found=$found"
if [ $rc -ne 0 ]; then
  grep -E 'FAILED|What went wrong|^e: |error:|Exception' -A4 "$E/gradle.log" | head -60 | tee /dev/stderr
  say '--- tail ---'
  tail -30 "$E/gradle.log" | tee /dev/stderr
fi
exit $rc
