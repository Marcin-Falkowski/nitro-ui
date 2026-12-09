set -e
export CC=clang CXX=clang++
git submodule update --init --recursive --depth 1 || git submodule update --init --recursive
SDKM="$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager"
yes | "$SDKM" 'platforms;android-36' 'ndk;29.0.14206865' 'cmake;3.22.1' > /tmp/sdkmanager.log 2>&1 || echo "sdkmanager exit=$? (continuing, checking installed dirs)"
for d in platforms/android-36 ndk/29.0.14206865 cmake/3.22.1; do if [ -d "$ANDROID_HOME/$d" ]; then echo "ok $d"; else echo "missing $d"; exit 1; fi; done
bun install --frozen-lockfile > /tmp/bun-install.log 2>&1 || (tail -n 40 /tmp/bun-install.log; exit 1)
ls apps/example/.nitro/android/ || true
test -f apps/example/.nitro/android/paths.properties && echo 'paths.properties ok'
test -f apps/example/.nitro/android/packages.json && echo 'packages.json ok' || echo 'packages.json MISSING'