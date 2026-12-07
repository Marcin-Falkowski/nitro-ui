set -euo pipefail
export EVIDENCE_DIR="${EVIDENCE_DIR:-$PWD/evidence}"
mkdir -p "$EVIDENCE_DIR"
bun install --frozen-lockfile >"$EVIDENCE_DIR/bun-install.log" 2>&1
bun run nitro-ui prepare >"$EVIDENCE_DIR/prepare.log" 2>&1
cd apps/example/android
chmod +x gradlew
