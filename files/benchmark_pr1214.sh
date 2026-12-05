set -euo pipefail

ROOT=$(pwd)
OUT="$ROOT/pr1214-ios-text-bench"
BASE_DIR="$OUT/base"
HEAD_DIR="$OUT/head"
rm -rf "$OUT"
mkdir -p "$BASE_DIR" "$HEAD_DIR"

echo "== Environment =="
uname -a
sw_vers
xcodebuild -version
python3 --version
bun --version
node --version || true

DEVICE_NAME="Nitro UI Harness"
RUNTIME="com.apple.CoreSimulator.SimRuntime.iOS-27-0"
TYPE="com.apple.CoreSimulator.SimDeviceType.iPhone-17"
BUNDLE="com.margelo.example"

run_side() {
  SIDE="$1"
  DEST="$2"
  echo "== Preparing $SIDE in $DEST =="
  cp -R "$ROOT/." "$DEST/repo"
  cd "$DEST/repo"

  bun install --frozen-lockfile
  python3 scripts/performance/ios/harness/stage.py "$PWD"

  export XCODE_XCCONFIG_FILE="$DEST/simulator.xcconfig"
  cat > "$XCODE_XCCONFIG_FILE" <<'EOF'
CODE_SIGNING_ALLOWED = NO
CODE_SIGNING_REQUIRED = NO
CODE_SIGN_IDENTITY =
EOF

  BUILD_LOG="$DEST/build.log"
  bun run packages/nitro-ui-cli/src/cli.ts ios --root apps/example --release --build-only > "$BUILD_LOG" 2>&1 || {
    tail -100 "$BUILD_LOG"
    exit 1
  }

  DEVICE=$(xcrun simctl create "$DEVICE_NAME-$SIDE" "$TYPE" "$RUNTIME")
  trap 'xcrun simctl delete "$DEVICE" >/dev/null 2>&1 || true' RETURN
  xcrun simctl boot "$DEVICE"
  xcrun simctl bootstatus "$DEVICE" -b

  APP_PATH=$(find "$HOME/Library/Developer/Xcode/DerivedData" -path "*Build/Products/Release-iphonesimulator/Example.app" | head -n 1)
  test -n "$APP_PATH"
  xcrun simctl install "$DEVICE" "$APP_PATH"

  python3 scripts/performance/ios/harness/run.py "$DEVICE" "$BUNDLE" "$DEST/results"

  python3 - <<'PY' "$DEST/results"
import json, pathlib, statistics, sys
root = pathlib.Path(sys.argv[1])
label = []
core = []
for path in sorted(root.glob('launch-*.json')):
    report = json.loads(path.read_text())
    by = {w['name']: w for w in report['windows']}
    label.append(by['text-update-label']['elapsedMs'])
    core.append(by['text-update-core-text']['elapsedMs'])
print('samples', len(label))
print('label_elapsed_ms', label)
print('core_text_elapsed_ms', core)
print('label_median_ms', statistics.median(label))
print('core_text_median_ms', statistics.median(core))
print('speedup_ratio_label_over_core', statistics.median(label)/statistics.median(core))
PY
}

run_side head "$HEAD_DIR"
