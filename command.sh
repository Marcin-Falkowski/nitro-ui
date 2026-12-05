set -euo pipefail
mkdir -p "$EVIDENCE_DIR"
tail -n 80 "$EVIDENCE_DIR/prepare.log"
printf '\n==== gradle test tail ====\n'
tail -n 120 "$EVIDENCE_DIR/runtime-resources-test.log"