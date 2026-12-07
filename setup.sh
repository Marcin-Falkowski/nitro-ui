set -euo pipefail
export EVIDENCE_DIR="${EVIDENCE_DIR:-$PWD/evidence}"
mkdir -p "$EVIDENCE_DIR"
bun install --frozen-lockfile >"$EVIDENCE_DIR/bun-install.log" 2>&1
bun run nitro-ui prepare >"$EVIDENCE_DIR/prepare.log" 2>&1
cd packages/nitro-ui-runtime/android
chmod +x gradlew || true
./gradlew :packages:nitro-ui-runtime:android:tasks --all >"$EVIDENCE_DIR/gradle-tasks.log" 2>&1 || true