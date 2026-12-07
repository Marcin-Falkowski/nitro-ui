set -euo pipefail
mkdir -p "$EVIDENCE_DIR"
bun install --frozen-lockfile >"$EVIDENCE_DIR/bun-install.log" 2>&1
"$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager" 'platforms;android-36' 'ndk;29.0.14206865' 'cmake;3.22.1' >"$EVIDENCE_DIR/sdkmanager.log" 2>&1
bash scripts/android/setup-maven-mirror.sh >"$EVIDENCE_DIR/maven-mirror.log" 2>&1