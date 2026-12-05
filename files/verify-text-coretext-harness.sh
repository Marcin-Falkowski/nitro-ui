#!/usr/bin/env bash
set -euo pipefail

ROOT=$(pwd)
BASE_DIR="$ROOT/_perf_base"
HEAD_DIR="$ROOT/_perf_head"
OUT_DIR="$ROOT/_perf_results"
DEVICE_NAME="Nitro UI Harness Verify"
DEVICE_TYPE="com.apple.CoreSimulator.SimDeviceType.iPhone-17"
RUNTIME="com.apple.CoreSimulator.SimRuntime.iOS-27-0"
PORT=19875

rm -rf "$BASE_DIR" "$HEAD_DIR" "$OUT_DIR"
mkdir -p "$OUT_DIR"
cp -R "$ROOT" "$BASE_DIR"
cp -R "$ROOT" "$HEAD_DIR"

run_arm() {
  local ARM_DIR="$1"
  local SIDE="$2"
  local DEST="$OUT_DIR/$SIDE"
  mkdir -p "$DEST"

  pushd "$ARM_DIR" >/dev/null

  if [[ "$SIDE" == "base" ]]; then
    git checkout --detach HEAD^ >/dev/null 2>&1
  fi

  python3 scripts/performance/ios/harness/stage.py "$ARM_DIR"
  bun install --frozen-lockfile

  export XCODE_XCCONFIG_FILE="$DEST/simulator.xcconfig"
  cat > "$XCODE_XCCONFIG_FILE" <<'EOF'
CODE_SIGNING_ALLOWED = NO
CODE_SIGNING_REQUIRED = NO
CODE_SIGN_IDENTITY =
EOF

  bun run packages/nitro-ui-cli/src/cli.ts ios --root apps/example --release --build-only > "$DEST/build.log" 2>&1

  local APP
  APP=$(find "$ARM_DIR/apps/example/ios/build" -path '*Release-iphonesimulator/*.app' | head -n 1)
  if [[ -z "$APP" ]]; then
    echo "No built app found for $SIDE" >&2
    exit 1
  fi

  local BUNDLE
  BUNDLE=$(/usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "$APP/Info.plist")

  xcrun simctl shutdown all >/dev/null 2>&1 || true
  local DEVICE
  DEVICE=$(xcrun simctl create "$DEVICE_NAME-$SIDE" "$DEVICE_TYPE" "$RUNTIME")
  trap 'xcrun simctl delete "$DEVICE" >/dev/null 2>&1 || true' RETURN
  xcrun simctl boot "$DEVICE"
  xcrun simctl bootstatus "$DEVICE" -b
  xcrun simctl install "$DEVICE" "$APP"

  python3 scripts/performance/ios/harness/run.py "$DEVICE" "$BUNDLE" "$DEST/raw" | tee "$DEST/driver.log"

  python3 - <<'PY' "$DEST"
import json, pathlib, statistics, sys
root = pathlib.Path(sys.argv[1]) / 'raw'
labels, cores = [], []
for p in sorted(root.glob('launch-*.json')):
    report = json.loads(p.read_text())
    windows = {w['name']: w for w in report['windows']}
    labels.append((windows['text-update-label']['elapsedMs'], windows['text-update-label']['threadCpuMs']))
    cores.append((windows['text-update-core-text']['elapsedMs'], windows['text-update-core-text']['threadCpuMs']))
print('side=', pathlib.Path(sys.argv[1]).name)
print('samples=', len(labels))
print('label_elapsed_ms=', [round(x[0], 3) for x in labels])
print('core_elapsed_ms=', [round(x[0], 3) for x in cores])
print('label_cpu_ms=', [round(x[1], 3) for x in labels])
print('core_cpu_ms=', [round(x[1], 3) for x in cores])
print('median_label_elapsed_ms=', round(statistics.median(x[0] for x in labels), 3))
print('median_core_elapsed_ms=', round(statistics.median(x[0] for x in cores), 3))
print('median_label_cpu_ms=', round(statistics.median(x[1] for x in labels), 3))
print('median_core_cpu_ms=', round(statistics.median(x[1] for x in cores), 3))
PY

  xcrun simctl delete "$DEVICE" >/dev/null 2>&1 || true
  trap - RETURN
  popd >/dev/null
}

run_arm "$BASE_DIR" base
run_arm "$HEAD_DIR" head

printf '\nEnvironment\n'
sw_vers
xcodebuild -version
bun --version
python3 --version
xcrun simctl list devicetypes | grep 'iPhone 17' | head -n 1 || true
xcrun simctl list runtimes | grep 'iOS 27' | head -n 3 || true
