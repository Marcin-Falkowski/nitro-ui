cd packages/nitro-ui-runtime/android
# If the broad test task is too noisy, rerun the focused class to get a decisive result.
./gradlew --no-daemon testDebugUnitTest --tests com.margelo.nitroui.runtime.NitroActivityShaderWarmupTest >"$EVIDENCE_DIR/focused.log" 2>&1
status=$?
set +e
xml=$(find . -path '*test-results/testDebugUnitTest/*.xml' | head -n 1)
if [ -n "$xml" ]; then cp "$xml" "$EVIDENCE_DIR/"; fi
exit $status