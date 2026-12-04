set -euo pipefail
cd apps/example/android
test -f app/build/outputs/apk/debug/app-debug.apk
test -f app/build/outputs/apk/release/app-release.apk
{ grep -E "BUILD SUCCESSFUL|BUILD FAILED|assembleDebug|assembleRelease|externalNativeBuild|CMake|unity|Unity" "$EVIDENCE_DIR/gradle-build.log" | tail -n 120; } >"$EVIDENCE_DIR/build-summary.txt" || true
cat "$EVIDENCE_DIR/build-summary.txt"