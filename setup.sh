set -e
EV="${EVIDENCE_DIR:-/tmp/evidence}"; mkdir -p "$EV"
git submodule update --init --depth 1 packages/nitro-hermes/hermes
"$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager" 'platforms;android-36' 'ndk;29.0.14206865' 'cmake;3.22.1' > "$EV/sdkmanager.log" 2>&1 < /dev/null || { tail -20 "$EV/sdkmanager.log"; exit 1; }
bun install --frozen-lockfile --ignore-scripts
bun run prepare-native
bash scripts/android/setup-maven-mirror.sh
