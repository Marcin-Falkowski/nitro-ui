#!/usr/bin/env bash
set -euo pipefail

ROOT=$(pwd)
OUT_BASE="$ROOT/out-base"
OUT_HEAD="$ROOT/out-head"
TMPDIR_ROOT="${TMPDIR:-/tmp}"

run_rev() {
  local SIDE="$1"
  local OUT="$2"
  local CHECKOUT="$ROOT/$SIDE"
  local DEVICE_NAME="Nitro UI Harness $SIDE"

  rm -rf "$OUT"
  mkdir -p "$OUT"

  pushd "$CHECKOUT" >/dev/null
  python3 scripts/performance/ios/harness/stage.py .
  bun install
  pushd apps/example >/dev/null
  printf 'ARCHS = arm64\n' > "$OUT/simulator.xcconfig"
  export XCODE_XCCONFIG_FILE="$OUT/simulator.xcconfig"
  bun run nitro-ui ios --release --build-only > "$OUT/build.log" 2>&1
  popd >/dev/null

  local APP="$CHECKOUT/apps/example/.nitro/build/Build/Products/Release-iphonesimulator/NitroUI Example.app"
  test -f "$APP/main.hbc"
  local BUNDLE_ID
  BUNDLE_ID=$(/usr/libexec/PlistBuddy -c 'Print CFBundleIdentifier' "$APP/Info.plist")

  local DEVICE
  DEVICE=$(xcrun simctl create "$DEVICE_NAME" com.apple.CoreSimulator.SimDeviceType.iPhone-17 com.apple.CoreSimulator.SimRuntime.iOS-27-0)
  trap 'xcrun simctl delete "$DEVICE" >/dev/null 2>&1 || true' RETURN
  xcrun simctl bootstatus "$DEVICE" -b
  xcrun simctl install "$DEVICE" "$APP"
  python3 scripts/performance/ios/harness/run.py "$DEVICE" "$BUNDLE_ID" "$OUT/harness" > "$OUT/run.log"
  xcrun simctl delete "$DEVICE"
  trap - RETURN
  popd >/dev/null
}

summarize_rev() {
  local NAME="$1"
  local OUT="$2"
  python3 - "$NAME" "$OUT" <<'PY'
import json, pathlib, statistics, sys, platform, subprocess
name = sys.argv[1]
out = pathlib.Path(sys.argv[2])
label_elapsed=[]
label_cpu=[]
core_elapsed=[]
core_cpu=[]
for p in sorted((out/'harness').glob('launch-*.json')):
    report=json.loads(p.read_text())
    windows={w['name']: w for w in report['windows']}
    label_elapsed.append(windows['text-update-label']['elapsedMs'])
    label_cpu.append(windows['text-update-label']['threadCpuMs'])
    core_elapsed.append(windows['text-update-core-text']['elapsedMs'])
    core_cpu.append(windows['text-update-core-text']['threadCpuMs'])

def fmt(xs):
    return f"n={len(xs)} samples={','.join(f'{x:.1f}' for x in xs)} median={statistics.median(xs):.1f}"
print(f'[{name}] text-update-label elapsedMs  ' + fmt(label_elapsed))
print(f'[{name}] text-update-core-text elapsedMs ' + fmt(core_elapsed))
print(f'[{name}] text-update-label threadCpuMs  ' + fmt(label_cpu))
print(f'[{name}] text-update-core-text threadCpuMs ' + fmt(core_cpu))
med_label=statistics.median(label_elapsed)
med_core=statistics.median(core_elapsed)
print(f'[{name}] elapsed change core-text vs label: {(med_core/med_label-1)*100:.1f}%')
med_label_cpu=statistics.median(label_cpu)
med_core_cpu=statistics.median(core_cpu)
print(f'[{name}] cpu change core-text vs label: {(med_core_cpu/med_label_cpu-1)*100:.1f}%')
print(f'[{name}] env macOS={platform.mac_ver()[0]} python={platform.python_version()} bun=' + subprocess.check_output(['bun','--version'], text=True).strip())
print(f'[{name}] xcode=' + subprocess.check_output(['xcodebuild','-version'], text=True).strip().replace('\n', '; '))
print(f'[{name}] sim runtimes: ' + subprocess.check_output(['xcrun','simctl','list','runtimes'], text=True).strip().splitlines()[-1])
PY
}

run_rev base "$OUT_BASE"
run_rev head "$OUT_HEAD"
summarize_rev base "$OUT_BASE"
summarize_rev head "$OUT_HEAD"
