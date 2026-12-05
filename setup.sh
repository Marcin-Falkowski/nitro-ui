set -euo pipefail
export CI=1
export EVIDENCE_DIR="${EVIDENCE_DIR:-$PWD/evidence}"
mkdir -p "$EVIDENCE_DIR"
bun install >"$EVIDENCE_DIR/bun-install.log" 2>&1
python3 scripts/performance/prepare.py >"$EVIDENCE_DIR/prepare.log" 2>&1