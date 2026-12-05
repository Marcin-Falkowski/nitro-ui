export ANDROID_SDK_ROOT="${ANDROID_SDK_ROOT:-${ANDROID_HOME:-$HOME/android-sdk}}"
export PATH="$ANDROID_SDK_ROOT/platform-tools:$PATH"
export EVIDENCE_DIR="$PWD/evidence" && mkdir -p "$EVIDENCE_DIR"
bun packages/nitro-ui-cli/src/cli.ts test --root apps/example --platform android --test-timeout 15000 --launch-timeout 180000 'android-view-layout\.harness\.tsx$' | tee "$EVIDENCE_DIR/android-view-layout.txt"