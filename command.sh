set -euo pipefail
export GRADLE_USER_HOME="$PWD/.gradle-home"
export ANDROID_SDK_ROOT="${ANDROID_SDK_ROOT:-${ANDROID_HOME:-/usr/local/lib/android/sdk}}"
export EVIDENCE_DIR="${EVIDENCE_DIR:-$PWD/evidence}"
cd apps/example/android
./gradlew --no-daemon :app:assembleDebug :app:assembleRelease 2>&1 | tee "$EVIDENCE_DIR/gradle-build.log"
test -f app/build/outputs/apk/debug/app-debug.apk
test -f app/build/outputs/apk/release/app-release.apk
{ grep -E "BUILD SUCCESSFUL|BUILD FAILED|externalNativeBuild|CMake|FAILED|error:" "$EVIDENCE_DIR/gradle-build.log" | tail -n 120; } > "$EVIDENCE_DIR/build-summary.txt" || true
cat "$EVIDENCE_DIR/build-summary.txt"