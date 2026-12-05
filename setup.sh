export ANDROID_SDK_ROOT="${ANDROID_SDK_ROOT:-${ANDROID_HOME:-$HOME/android-sdk}}"
export PATH="$ANDROID_SDK_ROOT/platform-tools:$PATH"
bun install