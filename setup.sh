set -euo pipefail
git submodule update --init --depth 1 packages/nitro-hermes/hermes > "$EVIDENCE_DIR/setup.log" 2>&1
(yes || true) | "$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager" 'platforms;android-36' 'ndk;29.0.14206865' 'cmake;3.22.1' >> "$EVIDENCE_DIR/setup.log" 2>&1
bun install --frozen-lockfile --ignore-scripts >> "$EVIDENCE_DIR/setup.log" 2>&1
bun run prepare-native >> "$EVIDENCE_DIR/setup.log" 2>&1
bash scripts/android/setup-maven-mirror.sh >> "$EVIDENCE_DIR/setup.log" 2>&1
tail -n 5 "$EVIDENCE_DIR/setup.log"