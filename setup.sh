set -euo pipefail
export EVIDENCE_DIR="${EVIDENCE_DIR:-$PWD/evidence}"
mkdir -p "$EVIDENCE_DIR"
git submodule update --init --recursive
bun install --frozen-lockfile
"$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager" 'platforms;android-36' 'ndk;29.0.14206865' 'cmake;3.22.1' >"$EVIDENCE_DIR/sdkmanager.log" 2>&1 || { tail -n 50 "$EVIDENCE_DIR/sdkmanager.log"; exit 1; }