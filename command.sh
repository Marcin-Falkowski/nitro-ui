set -euo pipefail
cd layout-scroll-axis-check
swift run --package-path . layout-scroll-axis-check > "$EVIDENCE_DIR/output.txt" 2> "$EVIDENCE_DIR/stderr.txt"
tail -n 20 "$EVIDENCE_DIR/output.txt"
