set -euo pipefail
export EVIDENCE_DIR="$PWD/evidence"
swift run --package-path Packages/StorageHashIdProbe > "$EVIDENCE_DIR/probe.out" 2> "$EVIDENCE_DIR/probe.err"
tail -n 20 "$EVIDENCE_DIR/probe.out"