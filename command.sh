set -euo pipefail
export EVIDENCE_DIR="${EVIDENCE_DIR:-$PWD/evidence}"
mkdir -p "$EVIDENCE_DIR"
printf 'prepare exit ok\n'
for f in "$EVIDENCE_DIR"/prepare.stderr.log "$EVIDENCE_DIR"/prepare.stdout.log "$EVIDENCE_DIR"/bun-install.stderr.log; do
  echo "--- ${f##*/} ---"
  tail -n 80 "$f" || true
done
python3 scripts/performance/run.py renderer_suite --max-pairs 1 >"$EVIDENCE_DIR/renderer-suite.stdout.log" 2>"$EVIDENCE_DIR/renderer-suite.stderr.log" || true
echo '--- renderer-suite stderr ---'
tail -n 80 "$EVIDENCE_DIR/renderer-suite.stderr.log" || true
echo '--- renderer-suite stdout matches ---'
grep -n "image-cache-rebind\|Expected .*visible native images\|toBe\|FAIL\|ERROR\|Traceback" "$EVIDENCE_DIR/renderer-suite.stdout.log" "$EVIDENCE_DIR/renderer-suite.stderr.log" | tail -n 80 || true