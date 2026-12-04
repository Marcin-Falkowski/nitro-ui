set -euo pipefail
export EVIDENCE_DIR="${EVIDENCE_DIR:-$(pwd)/evidence}"
mkdir -p "$EVIDENCE_DIR"
bun install --frozen-lockfile >"$EVIDENCE_DIR/bun-install.log" 2>&1
cd apps/example/android
chmod +x gradlew
./gradlew --version >"$EVIDENCE_DIR/gradle-version.log" 2>&1
