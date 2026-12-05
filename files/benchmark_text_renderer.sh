#!/usr/bin/env bash
set -euo pipefail

ROOT=$(pwd)
OUT_ROOT="$ROOT/benchmark-out"
APP_DIR="$ROOT/apps/example"
BUNDLE="com.margelo.nitroui.example"
DEVICE_NAME="Nitro UI Harness"
DEVICE_TYPE="com.apple.CoreSimulator.SimDeviceType.iPhone-17"
RUNTIME="com.apple.CoreSimulator.SimRuntime.iOS-27-0"

rm -rf "$OUT_ROOT"
mkdir -p "$OUT_ROOT"

python3 scripts/performance/ios/harness/stage.py "$ROOT"

BUILD_LOG="$OUT_ROOT/build.log"
export XCODE_XCCONFIG_FILE="$OUT_ROOT/simulator.xcconfig"
printf 'EXCLUDED_ARCHS[sdk=iphonesimulator*] = arm64\n' > "$XCODE_XCCONFIG_FILE"

bun install > "$OUT_ROOT/bun-install.log" 2>&1
bun run nitro-ui ios --release --build-only > "$BUILD_LOG" 2>&1 || { tail -100 "$BUILD_LOG"; exit 1; }

APP_PATH=$(find ~/Library/Developer/Xcode/DerivedData -path '*Build/Products/Release-iphonesimulator/NitroUI.app' | head -n 1)
if [[ -z "${APP_PATH:-}" || ! -d "$APP_PATH" ]]; then
  echo 'Could not locate built NitroUI.app'
  exit 1
fi

device=$(xcrun simctl create "$DEVICE_NAME" "$DEVICE_TYPE" "$RUNTIME")
cleanup() {
  xcrun simctl shutdown "$device" >/dev/null 2>&1 || true
  xcrun simctl delete "$device" >/dev/null 2>&1 || true
}
trap cleanup EXIT

xcrun simctl boot "$device"
xcrun simctl bootstatus "$device" -b
xcrun simctl install "$device" "$APP_PATH"

python3 scripts/performance/ios/harness/run.py "$device" "$BUNDLE" "$OUT_ROOT/raw"

python3 - <<'PY'
import json, os, platform, statistics, subprocess, sys
from pathlib import Path
out = Path('benchmark-out/raw')
label = []
core = []
for path in sorted(out.glob('launch-*.json')):
    report = json.loads(path.read_text())
    windows = {w['name']: w for w in report['windows']}
    label.append(windows['text-update-label']['elapsedMs'])
    core.append(windows['text-update-core-text']['elapsedMs'])
print('text-update-label elapsedMs samples:', label)
print('text-update-core-text elapsedMs samples:', core)
print('sample_count:', len(label))
print('label median_ms:', statistics.median(label))
print('core_text median_ms:', statistics.median(core))
print('label min_max_ms:', [min(label), max(label)])
print('core_text min_max_ms:', [min(core), max(core)])
print('speedup_median_x:', statistics.median(label) / statistics.median(core))
print('--- environment ---')
print('cwd:', os.getcwd())
print('python:', sys.version.split()[0])
print('platform:', platform.platform())
print('bun:', subprocess.check_output(['bun','--version'], text=True).strip())
print('xcodebuild:', subprocess.check_output(['xcodebuild','-version'], text=True).strip().replace('\n',' | '))
print('sim_runtime:', subprocess.check_output(['xcrun','simctl','list','runtimes','iOS','--json'], text=True)[:500])
PY
