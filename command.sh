set -euo pipefail
export GRADLE_USER_HOME="$PWD/.gradle-home"
export ANDROID_SDK_ROOT="${ANDROID_SDK_ROOT:-${ANDROID_HOME:-/usr/local/lib/android/sdk}}"
export EVIDENCE_DIR="${EVIDENCE_DIR:-$PWD/evidence}"
cd apps/example/android
./gradlew --no-daemon :app:assembleDebug --stacktrace 2>&1 | tee "$EVIDENCE_DIR/assemble-debug.log"
test -f app/build/outputs/apk/debug/app-debug.apk
{ grep -E "BUILD SUCCESSFUL|BUILD FAILED|externalNativeBuild|buildCMake|CMake Error|ninja: error| error: " "$EVIDENCE_DIR/assemble-debug.log" | tail -n 200; } > "$EVIDENCE_DIR/assemble-debug-summary.txt" || true
cat "$EVIDENCE_DIR/assemble-debug-summary.txt"