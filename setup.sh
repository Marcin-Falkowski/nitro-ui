set -euo pipefail
export CI=1
export EVIDENCE_DIR="${EVIDENCE_DIR:-$PWD/evidence}"
mkdir -p "$EVIDENCE_DIR"
# Install JS deps and Android build deps used by the example/perf harness
bun install >"$EVIDENCE_DIR/bun-install.log" 2>&1
cd apps/example/android
./gradlew --no-daemon :app:assembleDebug >"$EVIDENCE_DIR/gradle-assemble.log" 2>&1