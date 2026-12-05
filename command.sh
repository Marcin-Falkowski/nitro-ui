set -euo pipefail
export EVIDENCE_DIR="${EVIDENCE_DIR:-$PWD/evidence}"
mkdir -p "$EVIDENCE_DIR"
python3 scripts/performance/run.py renderer_suite --max-pairs 1 >"$EVIDENCE_DIR/renderer-suite.log" 2>&1 || true
grep -n "image-cache-rebind\|Expected .*visible native images\|toBe\|FAIL\|ERROR" "$EVIDENCE_DIR/renderer-suite.log" | tail -n 40