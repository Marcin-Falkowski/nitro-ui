#!/usr/bin/env bash
set -euo pipefail

ROOT=${1:-$PWD}
OUT=${2:-$ROOT/bench-out}
DEVICE_NAME="Nitro UI Harness"
DEVICE_TYPE="com.apple.CoreSimulator.SimDeviceType.iPhone-17"
RUNTIME="com.apple.CoreSimulator.SimRuntime.iOS-27-0"
BUNDLE="com.margelo.nitroui.example"
APP_REL="apps/example/build/Build/Products/Release-iphonesimulator/NitroUI Example.app"

rm -rf "$OUT"
mkdir -p "$OUT"

echo "repo=$ROOT"
echo "out=$OUT"

python3 "$ROOT/scripts/performance/ios/harness/stage.py" "$ROOT"

export XCODE_XCCONFIG_FILE="$OUT/simulator.xcconfig"
cat > "$XCODE_XCCONFIG_FILE" <<'EOF'
CODE_SIGNING_ALLOWED = NO
CODE_SIGNING_REQUIRED = NO
CODE_SIGN_IDENTITY =
EOF

cd "$ROOT/apps/example"
xcodebuild \
  -project "NitroUI Example.xcodeproj" \
  -scheme "NitroUI Example" \
  -configuration Release \
  -sdk iphonesimulator \
  -derivedDataPath build \
  build > "$OUT/xcodebuild.log" 2>&1 || { tail -200 "$OUT/xcodebuild.log"; exit 1; }

APP="$ROOT/$APP_REL"
[ -d "$APP" ] || { echo "missing app: $APP"; exit 1; }

xcrun simctl shutdown all || true
DEVICE=$(xcrun simctl create "$DEVICE_NAME" "$DEVICE_TYPE" "$RUNTIME")
trap 'xcrun simctl delete "$DEVICE" >/dev/null 2>&1 || true' EXIT
xcrun simctl boot "$DEVICE"
xcrun simctl bootstatus "$DEVICE" -b
xcrun simctl install "$DEVICE" "$APP"

python3 "$ROOT/scripts/performance/ios/harness/run.py" "$DEVICE" "$BUNDLE" "$OUT/runs" | tee "$OUT/run.log"

python3 - "$OUT/runs" <<'PY'
import json, pathlib, statistics, sys
runs = pathlib.Path(sys.argv[1])
label = []
core = []
for path in sorted(runs.glob('launch-*.json')):
    report = json.loads(path.read_text())
    by = {w['name']: w for w in report['windows']}
    label.append(by['text-update-label']['elapsedMs'])
    core.append(by['text-update-core-text']['elapsedMs'])
print('samples', len(label))
print('label_elapsed_ms', label)
print('core_text_elapsed_ms', core)
print('label_median_ms', statistics.median(label))
print('core_text_median_ms', statistics.median(core))
print('speedup_x', statistics.median(label) / statistics.median(core))
PY

printf 'env runner=macos\n'
uname -a
sw_vers
xcodebuild -version
bun --version
python3 --version
