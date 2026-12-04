set -euo pipefail
export BUN_INSTALL_CACHE_DIR="$PWD/.bun-cache"
export GRADLE_USER_HOME="$PWD/.gradle-home"
export ANDROID_SDK_ROOT="${ANDROID_SDK_ROOT:-${ANDROID_HOME:-/usr/local/lib/android/sdk}}"
export EVIDENCE_DIR="${EVIDENCE_DIR:-$PWD/evidence}"
mkdir -p "$EVIDENCE_DIR"
bun install >"$EVIDENCE_DIR/bun-install.log" 2>&1
bun run prepare-native >"$EVIDENCE_DIR/prepare-native.log" 2>&1
