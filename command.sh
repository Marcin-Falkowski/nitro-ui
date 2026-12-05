set -euo pipefail
mkdir -p "$EVIDENCE_DIR"
test/starlight-rounding/build/starlight_rounding_harness | tee "$EVIDENCE_DIR/harness.out"