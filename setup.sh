set -e
export CC=clang CXX=clang++
git submodule update --init --recursive --depth 1 || git submodule update --init --recursive
SDKM="$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager"
yes | "$SDKM" 'platforms;android-36' 'ndk;29.0.14206865' 'cmake;3.22.1' > /tmp/sdkmanager.log 2>&1 || echo "sdkmanager exit=$? (continuing, checking installed dirs)"
tr '\r' '\n' < /tmp/sdkmanager.log | grep -iE 'error|warning|fail|denied' | tail -n 20 || true
for d in platforms/android-36 ndk/29.0.14206865 cmake/3.22.1; do if [ -d "$ANDROID_HOME/$d" ]; then echo "ok $d"; else echo "missing $d"; exit 1; fi; done
bun install --frozen-lockfile > /tmp/bun-install.log 2>&1 || (tail -n 40 /tmp/bun-install.log; exit 1)
if [ -f apps/example/.nitro/android/paths.properties ]; then cat apps/example/.nitro/android/paths.properties; else echo 'paths.properties missing'; ls -la apps/example/.nitro/android || true; exit 1; fi