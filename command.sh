set -euo pipefail
cd apps/example/android
ls -1 app/build/outputs/apk/debug app/build/outputs/apk/release >"$EVIDENCE_DIR/apk-list.txt"
grep -E "BUILD SUCCESSFUL|BUILD FAILED|recordDebugNitroUIApk|assembleRelease|externalNativeBuild|Unity|unity" "$EVIDENCE_DIR/gradle-build.log" | tail -n 40