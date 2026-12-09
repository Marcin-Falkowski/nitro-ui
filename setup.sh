set -e
export CC=clang CXX=clang++
git submodule update --init --recursive --depth 1 || git submodule update --init --recursive
yes | "$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager" 'platforms;android-36' 'ndk;29.0.14206865' 'cmake;3.22.1' > /tmp/sdkmanager.log 2>&1 || (tail -n 20 /tmp/sdkmanager.log; exit 1)
bun install --frozen-lockfile > /tmp/bun-install.log 2>&1 || (tail -n 40 /tmp/bun-install.log; exit 1)
test -f apps/example/.nitro/android/paths.properties && cat apps/example/.nitro/android/paths.properties