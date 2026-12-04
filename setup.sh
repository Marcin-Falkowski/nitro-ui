git submodule update --init --recursive
bun install --frozen-lockfile
"$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager" 'platforms;android-36' 'ndk;29.0.14206865' 'cmake;3.22.1' >/dev/null
cd apps/example
bun run prepare-native