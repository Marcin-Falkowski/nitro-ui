set -euo pipefail
cd apps/example/android
for f in app/build/outputs/apk/debug/*.apk app/build/outputs/apk/release/*.apk; do
  test -f "$f" && echo "APK: $f"
done
grep -E "BUILD SUCCESSFUL|FAILED|Unity|externalNativeBuild|recordDebugNitroUIApk|assembleRelease" -n "${EVIDENCE_DIR:-$PWD/../../evidence}/gradle-build.log" | tail -n 20 || true