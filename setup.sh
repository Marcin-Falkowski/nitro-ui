export ANDROID_HOME="${ANDROID_SDK_ROOT:-$ANDROID_HOME}"
if [ -z "$ANDROID_HOME" ]; then
  for d in /usr/local/lib/android/sdk /opt/android-sdk /usr/lib/android-sdk "$HOME/Android/Sdk"; do
    if [ -d "$d/platform-tools" ]; then export ANDROID_HOME="$d"; break; fi
  done
fi
export ANDROID_SDK_ROOT="$ANDROID_HOME"
export PATH="$ANDROID_HOME/platform-tools:$PATH"
bun install
cd apps/example
adb devices > "$EVIDENCE_DIR/adb-devices.txt"