exec 2>&1
echo CMD_START
repo=$(pwd)
if ! cd apps/example/android; then echo CD_FAILED; exit 2; fi
./gradlew :runtime:testDebugUnitTest --tests 'com.margelo.nitro.renderer.ScrollViewFrameOrderTest' --console=plain > "$EVIDENCE_DIR/gradle.log" 2>&1
status=$?
echo GRADLE_EXIT=$status
cd "$repo"
found=0
for f in $(find . -path '*test-results*' -name '*ScrollViewFrameOrderTest*.xml' 2>/dev/null); do found=1; cp "$f" "$EVIDENCE_DIR/"; grep -oE '<testcase name="[^"]*"|<failure message="[^"]{0,240}|FRAMEORDER.*' "$f"; done
echo XML_FOUND=$found
grep -E 'FAILED|BUILD|error:|^e: |What went wrong' -A3 "$EVIDENCE_DIR/gradle.log" | head -40
if [ $status -ne 0 ] && [ $found -eq 0 ]; then echo '--- gradle.log tail ---'; grep -vE '^\s+at ' "$EVIDENCE_DIR/gradle.log" | tail -40; fi
exit $status