set -euo pipefail
export EVIDENCE_DIR="${EVIDENCE_DIR:-$PWD/evidence}"
mkdir -p "$EVIDENCE_DIR"
bun install --frozen-lockfile >"$EVIDENCE_DIR/bun-install.log" 2>&1
bun run nitro-ui prepare >"$EVIDENCE_DIR/prepare.log" 2>&1
cd packages/nitro-ui-runtime/android
./gradlew --version >"$EVIDENCE_DIR/gradle-version.log" 2>&1 || gradle --version >"$EVIDENCE_DIR/gradle-version.log" 2>&1
./gradlew tasks --all >"$EVIDENCE_DIR/gradle-tasks.log" 2>&1 || gradle tasks --all >"$EVIDENCE_DIR/gradle-tasks.log" 2>&1