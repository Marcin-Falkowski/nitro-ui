set -euo pipefail
cd apps/example/android
./gradlew --no-daemon :app:assembleDebug --stacktrace 2>&1 | tee "$EVIDENCE_DIR/android-assemble.log"
status=${PIPESTATUS[0]}
if [ "$status" -ne 0 ]; then
  echo "assembleDebug failed with exit $status" >&2
  exit "$status"
fi
