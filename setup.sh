cd packages/nitro-ui-runtime/android
if [ -f ../../../package.json ]; then true; fi
./gradlew --no-daemon testDebugUnitTest -x lint >"$EVIDENCE_DIR/gradle-test.log" 2>&1 || true