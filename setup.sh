set -euo pipefail
export GRADLE_USER_HOME="$PWD/.gradle-home"
export BUN_INSTALL_CACHE_DIR="$PWD/.bun-cache"
export EVIDENCE_DIR="${EVIDENCE_DIR:-$PWD/evidence}"
mkdir -p "$EVIDENCE_DIR"
bun install >"$EVIDENCE_DIR/bun-install.log" 2>&1
cd apps/example/android
../../gradlew --no-daemon :app:recordDebugNitroUIApk :app:assembleRelease >"$EVIDENCE_DIR/gradle-build.log" 2>&1