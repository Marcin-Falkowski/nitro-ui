set -euxo pipefail
"$EVIDENCE_DIR/build/starlight_scroll_axis_repro" >"$EVIDENCE_DIR/run.log" 2>&1 || { tail -n 80 "$EVIDENCE_DIR/run.log"; exit 1; }
tail -n 20 "$EVIDENCE_DIR/run.log"