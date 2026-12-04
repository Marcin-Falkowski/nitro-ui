set -euo pipefail
export GRADLE_USER_HOME="$PWD/.gradle-home"
export BUN_INSTALL_CACHE_DIR="$PWD/.bun-cache"
export ANDROID_SDK_ROOT="${ANDROID_SDK_ROOT:-${ANDROID_HOME:-/usr/local/lib/android/sdk}}"
export EVIDENCE_DIR="${EVIDENCE_DIR:-$PWD/evidence}"
mkdir -p "$EVIDENCE_DIR"
bun install 2>&1 | tee "$EVIDENCE_DIR/bun-install.log"
bun run nitro-ui prepare apps/example 2>&1 | tee "$EVIDENCE_DIR/prepare.log"
chmod +x apps/example/android/gradlew