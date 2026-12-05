set -euxo pipefail
"$EVIDENCE_DIR/build/rounding_harness" | tee "$EVIDENCE_DIR/rounding-harness.log"