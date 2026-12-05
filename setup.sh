set -euo pipefail
export CI=1
export EVIDENCE_DIR="${EVIDENCE_DIR:-$PWD/evidence}"
mkdir -p "$EVIDENCE_DIR"
bun install >"$EVIDENCE_DIR/bun-install.stdout.log" 2>"$EVIDENCE_DIR/bun-install.stderr.log"
python3 scripts/performance/prepare.py >"$EVIDENCE_DIR/prepare.stdout.log" 2>"$EVIDENCE_DIR/prepare.stderr.log"