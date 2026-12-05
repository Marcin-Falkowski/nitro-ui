export ANDROID_SDK_ROOT="${ANDROID_SDK_ROOT:-${ANDROID_HOME:-$HOME/android-sdk}}"
export ANDROID_HOME="$ANDROID_SDK_ROOT"
for base in "$ANDROID_SDK_ROOT" "$HOME/Android/Sdk" "$HOME/android-sdk" "/usr/local/lib/android/sdk"; do
  if [ -d "$base/platform-tools" ]; then
    export ANDROID_SDK_ROOT="$base"
    export ANDROID_HOME="$base"
    break
  fi
done
export PATH="$ANDROID_SDK_ROOT/platform-tools:$PATH"
bun install