git submodule update --init --recursive
bun install --frozen-lockfile --ignore-scripts
export ANDROID_SDK_ROOT="${ANDROID_HOME:-$ANDROID_SDK_ROOT}"
"$ANDROID_SDK_ROOT/cmdline-tools/latest/bin/sdkmanager" 'platforms;android-36' 'ndk;29.0.14206865' 'cmake;3.22.1' >/dev/null
cd apps/example
bun x nitro-ui prepare android >/dev/null
