set -euo pipefail
cd apps/example/android
test -f app/build/outputs/apk/release/app-release.apk
test -f app/build/outputs/apk/debug/app-debug.apk
grep -E "BUILD SUCCESSFUL|BUILD FAILED|recordDebugNitroUIApk|assembleRelease|externalNativeBuild|Unity|unity" "$EVIDENCE_DIR/gradle-build.log" | tail -n 80 >"$EVIDENCE_DIR/build-summary.txt"
cat "$EVIDENCE_DIR/build-summary.txt"