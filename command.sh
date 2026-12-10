set +e
REPO=$(pwd)
filters="--tests com.margelo.nitro.renderer.ViewStateLayoutPassReviewTest"
if [ -f packages/nitro-ui-runtime/android/src/test/java/com/margelo/nitro/renderer/ViewStateLayoutPassTest.kt ]; then filters="$filters --tests com.margelo.nitro.renderer.ViewStateLayoutPassTest"; fi
run_gradle() {
  (cd "$REPO/apps/example/android" && ./gradlew :runtime:testDebugUnitTest $filters --console=plain > "$EVIDENCE_DIR/gradle-$1.log" 2>&1)
}
run_gradle 1
status=$?
xmls=$(find "$REPO/apps" "$REPO/packages" -name 'TEST-*ViewStateLayoutPass*.xml' 2>/dev/null | head -1)
if [ $status -ne 0 ] && [ -z "$xmls" ]; then
  echo "=== attempt 1 failed without test XML; diagnostics ==="
  grep -n -A12 'What went wrong' "$EVIDENCE_DIR/gradle-1.log" | head -40
  grep -nE '^e: ' "$EVIDENCE_DIR/gradle-1.log" | head -20
  echo "=== retrying ==="
  run_gradle 2
  status=$?
  grep -n -A12 'What went wrong' "$EVIDENCE_DIR/gradle-2.log" | head -40
  grep -nE '^e: ' "$EVIDENCE_DIR/gradle-2.log" | head -20
fi
mkdir -p "$EVIDENCE_DIR/xml"
find "$REPO/apps" "$REPO/packages" -name 'TEST-*ViewStateLayoutPass*.xml' -exec cp {} "$EVIDENCE_DIR/xml/" \; 2>/dev/null
for f in "$EVIDENCE_DIR"/xml/*.xml; do [ -f "$f" ] || continue; python3 -I - "$f" <<'EOF'
import sys, xml.etree.ElementTree as ET
r = ET.parse(sys.argv[1]).getroot()
print(r.get('name'), 'tests', r.get('tests'), 'failures', r.get('failures'), 'errors', r.get('errors'))
for c in r.iter('testcase'):
    bad = c.find('failure') if c.find('failure') is not None else c.find('error')
    print('  ', 'FAIL' if bad is not None else 'PASS', c.get('name'), ('- ' + (bad.get('message') or '')[:160]) if bad is not None else '')
EOF
done
grep -hE 'BUILD (SUCCESSFUL|FAILED)' "$EVIDENCE_DIR"/gradle-*.log | tail -2
echo "gradle exit $status"
exit $status