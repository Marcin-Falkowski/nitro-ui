set -euo pipefail
export EVIDENCE_DIR="${EVIDENCE_DIR:-$PWD/evidence}"
mkdir -p "$EVIDENCE_DIR"
node -v > /dev/null
bun -v > /dev/null
./scripts/setup-nitro-runtime.sh > "$EVIDENCE_DIR/setup.log" 2>&1 || ./scripts/prepare.sh > "$EVIDENCE_DIR/setup.log" 2>&1 || true