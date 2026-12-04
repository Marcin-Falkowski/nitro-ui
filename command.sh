set -euo pipefail
cd apps/example/android
./gradlew --no-daemon :app:assembleDebug --stacktrace 2>&1 | tee "$EVIDENCE_DIR/android-assemble.log"