set -e
git submodule update --init --depth 1 packages/nitro-hermes/hermes
set +e
yes | "$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager" 'platforms;android-36' 'ndk;29.0.14206865' 'cmake;3.22.1' > /tmp/sdkmanager.raw 2>&1
echo "sdkmanager exit=$?"
tr '\r' '\n' < /tmp/sdkmanager.raw | grep -v -E 'Downloading|Unzipping' | tail -15
set -e
for p in platforms/android-36 ndk/29.0.14206865 cmake/3.22.1; do test -d "$ANDROID_HOME/$p" || { echo "missing $p"; exit 1; }; done
bun install --frozen-lockfile --ignore-scripts
bun run prepare-native
bash scripts/android/setup-maven-mirror.sh