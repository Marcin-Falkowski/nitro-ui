export EVIDENCE_DIR="${EVIDENCE_DIR:-$PWD/evidence}"
mkdir -p "$EVIDENCE_DIR"
cd apps/example/android
./gradlew -I ../../scripts/android/print-maven-urls.init.gradle help --no-daemon --console=plain > "$EVIDENCE_DIR/gradle-mirror-check.log" 2>&1
status=$?
tail -n 40 "$EVIDENCE_DIR/gradle-mirror-check.log"
exit $status