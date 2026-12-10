set +e
filters="--tests com.margelo.nitro.renderer.ViewStateLayoutPassReviewTest"
if [ -f packages/nitro-ui-runtime/android/src/test/java/com/margelo/nitro/renderer/ViewStateLayoutPassTest.kt ]; then filters="$filters --tests com.margelo.nitro.renderer.ViewStateLayoutPassTest"; fi
cd apps/example/android
./gradlew :runtime:testDebugUnitTest $filters --console=plain > "$EVIDENCE_DIR/gradle.log" 2>&1
status=$?
cd ../../..
mkdir -p "$EVIDENCE_DIR/xml"
find . -path ./node_modules -prune -o -name 'TEST-*ViewStateLayoutPass*.xml' -print -exec cp {} "$EVIDENCE_DIR/xml/" \;
for f in "$EVIDENCE_DIR"/xml/*.xml; do [ -f "$f" ] || continue; python3 -I - "$f" <<'EOF'
import sys, xml.etree.ElementTree as ET
r = ET.parse(sys.argv[1]).getroot()
print(r.get('name'), 'tests', r.get('tests'), 'failures', r.get('failures'), 'errors', r.get('errors'))
for c in r.iter('testcase'):
    bad = c.find('failure') if c.find('failure') is not None else c.find('error')
    print('  ', 'FAIL' if bad is not None else 'PASS', c.get('name'), ('- ' + (bad.get('message') or '')[:160]) if bad is not None else '')
EOF
done
grep -E 'BUILD (SUCCESSFUL|FAILED)|^e: |FAILED' "$EVIDENCE_DIR/gradle.log" | head -30
echo "gradle exit $status"
exit $status