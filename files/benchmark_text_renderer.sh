#!/usr/bin/env bash
set -euo pipefail

ROOT=$(pwd)
OUT_BASE="${ROOT}/bench-output"
mkdir -p "$OUT_BASE"

python3 scripts/performance/ios/harness/stage.py .
bun install

pushd apps/example >/dev/null
echo 'ARCHS = arm64' > "$OUT_BASE/simulator.xcconfig"
export XCODE_XCCONFIG_FILE="$OUT_BASE/simulator.xcconfig"
bun run nitro-ui ios --release --build-only > "$OUT_BASE/build.log" 2>&1 || { tail -100 "$OUT_BASE/build.log"; exit 1; }
popd >/dev/null

APP="apps/example/.nitro/build/Build/Products/Release-iphonesimulator/NitroUI Example.app"
test -f "$APP/main.hbc"
BUNDLE_ID=$(/usr/libexec/PlistBuddy -c 'Print CFBundleIdentifier' "$APP/Info.plist")
DEVICE=$(xcrun simctl create "Nitro UI Harness" com.apple.CoreSimulator.SimDeviceType.iPhone-17 com.apple.CoreSimulator.SimRuntime.iOS-27-0)
cleanup() { xcrun simctl delete "$DEVICE" >/dev/null 2>&1 || true; }
trap cleanup EXIT
xcrun simctl bootstatus "$DEVICE" -b
xcrun simctl install "$DEVICE" "$APP"
python3 scripts/performance/ios/harness/run.py "$DEVICE" "$BUNDLE_ID" "$OUT_BASE/harness"

python3 - <<'PY'
import json, os, platform, subprocess, sys
from pathlib import Path
out = Path('bench-output/harness')
label = []
core = []
for p in sorted(out.glob('launch-*.json')):
    report = json.loads(p.read_text())
    windows = {w['name']: w for w in report['windows']}
    label.append((windows['text-update-label']['elapsedMs'], windows['text-update-label']['threadCpuMs']))
    core.append((windows['text-update-core-text']['elapsedMs'], windows['text-update-core-text']['threadCpuMs']))
print('samples', len(label))
print('label elapsedMs', [round(x[0], 3) for x in label])
print('label threadCpuMs', [round(x[1], 3) for x in label])
print('core-text elapsedMs', [round(x[0], 3) for x in core])
print('core-text threadCpuMs', [round(x[1], 3) for x in core])
print('env runner=macos')
print('env macOS', platform.mac_ver()[0])
print('env xcode', subprocess.check_output(['xcodebuild', '-version'], text=True).strip().replace('\n', ' | '))
print('env bun', subprocess.check_output(['bun', '--version'], text=True).strip())
print('env simulator runtimes:')
print(subprocess.check_output(['xcrun', 'simctl', 'list', 'runtimes'], text=True))
PY
