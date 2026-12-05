#!/usr/bin/env bash
set -euo pipefail

ROOT=$(pwd)
APP_DIR="$ROOT/apps/example"
OUT_ROOT="$ROOT/.bench-text-harness"
DEVICE_NAME="Nitro UI Harness Bench"
DEVICE_TYPE="com.apple.CoreSimulator.SimDeviceType.iPhone-17"
RUNTIME="com.apple.CoreSimulator.SimRuntime.iOS-27-0"

rm -rf "$OUT_ROOT"
mkdir -p "$OUT_ROOT"

python3 "$ROOT/scripts/performance/ios/harness/stage.py" "$ROOT"

cd "$ROOT"
bun install --frozen-lockfile

cd "$APP_DIR"
echo 'ARCHS = arm64' > "$OUT_ROOT/simulator.xcconfig"
export XCODE_XCCONFIG_FILE="$OUT_ROOT/simulator.xcconfig"
bun run nitro-ui ios --release --build-only > "$OUT_ROOT/build.log" 2>&1 || { tail -100 "$OUT_ROOT/build.log"; exit 1; }

APP="$APP_DIR/.nitro/build/Build/Products/Release-iphonesimulator/NitroUI Example.app"
test -f "$APP/main.hbc"
BUNDLE_ID=$(/usr/libexec/PlistBuddy -c 'Print CFBundleIdentifier' "$APP/Info.plist")

cleanup() {
  if [[ -n "${DEVICE:-}" ]]; then
    xcrun simctl shutdown "$DEVICE" >/dev/null 2>&1 || true
    xcrun simctl delete "$DEVICE" >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT

DEVICE=$(xcrun simctl create "$DEVICE_NAME" "$DEVICE_TYPE" "$RUNTIME")
xcrun simctl bootstatus "$DEVICE" -b
xcrun simctl install "$DEVICE" "$APP"
python3 "$ROOT/scripts/performance/ios/harness/run.py" "$DEVICE" "$BUNDLE_ID" "$OUT_ROOT/harness"

python3 - <<'PY'
import json, os, platform, subprocess, statistics
from pathlib import Path
out = Path('.bench-text-harness/harness')
label_elapsed=[]
label_cpu=[]
core_elapsed=[]
core_cpu=[]
for p in sorted(out.glob('launch-*.json')):
    report=json.loads(p.read_text())
    windows={w['name']: w for w in report['windows']}
    le=windows['text-update-label']['elapsedMs']
    lc=windows['text-update-label']['threadCpuMs']
    ce=windows['text-update-core-text']['elapsedMs']
    cc=windows['text-update-core-text']['threadCpuMs']
    label_elapsed.append(le); label_cpu.append(lc)
    core_elapsed.append(ce); core_cpu.append(cc)
    print(f"{p.name}: label elapsed={le:.3f} ms cpu={lc:.3f} ms | core-text elapsed={ce:.3f} ms cpu={cc:.3f} ms")

def summ(name, vals, unit='ms'):
    print(f"{name}: n={len(vals)} min={min(vals):.3f} {unit} median={statistics.median(vals):.3f} {unit} max={max(vals):.3f} {unit}")

summ('label elapsed', label_elapsed)
summ('core-text elapsed', core_elapsed)
summ('label cpu', label_cpu)
summ('core-text cpu', core_cpu)
print(f"elapsed speedup median: {statistics.median(label_elapsed)/statistics.median(core_elapsed):.2f}x")
print(f"cpu speedup median: {statistics.median(label_cpu)/statistics.median(core_cpu):.2f}x")
print('environment:')
print('  macOS:', platform.mac_ver()[0])
print('  machine:', platform.machine())
print('  bun:', subprocess.check_output(['bun','--version'], text=True).strip())
print('  xcode:', subprocess.check_output(['xcodebuild','-version'], text=True).strip().replace('\n', ' | '))
print('  simulator runtimes:')
print('   ', subprocess.check_output(['xcrun','simctl','list','runtimes','iOS','--json'], text=True)[:400].replace('\n',' '))
PY
