set -euo pipefail
export EVIDENCE_DIR=${EVIDENCE_DIR:-$PWD/evidence}
mkdir -p "$EVIDENCE_DIR"
xcodebuild test \
  -scheme NitroUIRenderer \
  -destination 'platform=iOS Simulator,name=iPhone 16' \
  -testPlan '' \
  -resultBundlePath "$EVIDENCE_DIR/LabelViewBackgroundColorTests.xcresult" \
  2>&1 | tee "$EVIDENCE_DIR/xcodebuild-labelview.log"