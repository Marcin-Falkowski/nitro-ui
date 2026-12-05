set -euxo pipefail
cd packages/nitro-ui-renderer
swift test --filter ScrollViewContentGeometryTests 2>&1 | tee "$EVIDENCE_DIR/scrollview-content-geometry.log"