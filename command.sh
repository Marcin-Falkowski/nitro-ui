set +e
set +o pipefail
export CC=clang CXX=clang++
mkdir -p "$EVIDENCE_DIR"
ROOT=$(pwd)
echo "packages.json: $(test -f apps/example/.nitro/android/packages.json && echo present || echo missing)"
cd apps/example/android
./gradlew :runtime:testDebugUnitTest --tests 'com.margelo.nitro.renderer.ZeroAreaChildTest' --no-daemon --console=plain > "$EVIDENCE_DIR/gradle.log" 2>&1
status=$?
cd "$ROOT"
echo "gradle exit=$status"
grep -nE '^e: |error:|What went wrong|Caused by|ZeroAreaChildTest > |BUILD (SUCCESSFUL|FAILED)' "$EVIDENCE_DIR/gradle.log" | cut -c1-300 | head -n 40
grep -n -A6 'What went wrong' "$EVIDENCE_DIR/gradle.log" | cut -c1-300 | head -n 20
found=0
for f in $(find . -path ./node_modules -prune -o -name 'TEST-*ZeroAreaChildTest*.xml' -print 2>/dev/null); do
  found=1
  cp "$f" "$EVIDENCE_DIR/"
  grep -E '<testsuite|<testcase|<failure|ZERO_AREA' "$f" | cut -c1-400
done
if [ "$found" = 0 ]; then echo 'no test XML found; last log lines:'; tail -n 40 "$EVIDENCE_DIR/gradle.log" | cut -c1-300; fi
exit $status