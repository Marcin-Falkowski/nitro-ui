set -e
git submodule update --init --recursive --depth 1
"$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager" 'platforms;android-36' 'ndk;29.0.14206865' 'cmake;3.22.1' < /dev/null > /tmp/sdkmanager.log 2>&1 || { tail -20 /tmp/sdkmanager.log; exit 1; }
bun install --frozen-lockfile --ignore-scripts > /tmp/bun-install.log 2>&1 || { tail -30 /tmp/bun-install.log; exit 1; }
bun run prepare-native > /tmp/prepare.log 2>&1 || { tail -30 /tmp/prepare.log; exit 1; }
ls apps/example/.nitro/android/paths.properties
bash scripts/android/setup-maven-mirror.sh
echo setup-ok