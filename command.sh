set -euo pipefail
cd apps/example
if [ ! -f .nitro/android/paths.properties ]; then
  echo 'missing .nitro/android/paths.properties after prepare-native' >&2
  exit 1
fi
cd android
./gradlew --no-daemon :app:assembleDebug --stacktrace 2>&1 | tee "$EVIDENCE_DIR/android-assemble.log"
