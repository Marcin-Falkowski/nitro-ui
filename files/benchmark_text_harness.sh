#!/usr/bin/env bash
set -euo pipefail

ROOT=$(pwd)
OUT_BASE="$ROOT/bench-out/base"
OUT_HEAD="$ROOT/bench-out/head"
DEVICE_NAME="Nitro UI Harness"
DEVICE_TYPE="com.apple.CoreSimulator.SimDeviceType.iPhone-17"
RUNTIME="com.apple.CoreSimulator.SimRuntime.iOS-27-0"
BUNDLE="com.margelo.nitroui.example"

rm -rf "$ROOT/bench-out"
mkdir -p "$OUT_BASE" "$OUT_HEAD"

run_side() {
  local side="$1"
  local out="$2"
  local work="$ROOT/$side"

  pushd "$work" >/dev/null

  python3 scripts/performance/ios/harness/stage.py "$work"
  bun install --frozen-lockfile

  export XCODE_XCCONFIG_FILE="$TMPDIR/simulator.xcconfig"
  printf 'CODE_SIGNING_ALLOWED = NO\nCODE_SIGNING_REQUIRED = NO\nCODE_SIGN_IDENTITY =\n' > "$XCODE_XCCONFIG_FILE"

  bun run nitro-ui ios --release --build-only > "$out/build.log" 2>&1

  xcrun simctl shutdown all >/dev/null 2>&1 || true
  local device
  device=$(xcrun simctl create "$DEVICE_NAME-$side" "$DEVICE_TYPE" "$RUNTIME")
  trap 'xcrun simctl delete "$device" >/dev/null 2>&1 || true' RETURN
  xcrun simctl boot "$device"
  xcrun simctl bootstatus "$device" -b

  APP_PATH=$(find "$work/apps/example" -path '*Release-iphonesimulator/*.app' -name '*.app' | head -n 1)
  test -n "$APP_PATH"
  xcrun simctl install "$device" "$APP_PATH"

  python3 scripts/performance/ios/harness/run.py "$device" "$BUNDLE" "$out/raw" | tee "$out/launches.txt"

  python3 - <<'PY' "$out/raw"
import json, pathlib, statistics, sys
raw = pathlib.Path(sys.argv[1])
label_elapsed=[]; core_elapsed=[]; label_cpu=[]; core_cpu=[]
for p in sorted(raw.glob('launch-*.json')):
    report=json.loads(p.read_text())
    by={w['name']:w for w in report['windows']}
    label_elapsed.append(by['text-update-label']['elapsedMs'])
    core_elapsed.append(by['text-update-core-text']['elapsedMs'])
    label_cpu.append(by['text-update-label']['threadCpuMs'])
    core_cpu.append(by['text-update-core-text']['threadCpuMs'])
print('samples', len(label_elapsed))
print('label elapsed ms', label_elapsed)
print('core-text elapsed ms', core_elapsed)
print('label cpu ms', label_cpu)
print('core-text cpu ms', core_cpu)
print('median label elapsed ms', statistics.median(label_elapsed))
print('median core elapsed ms', statistics.median(core_elapsed))
print('median label cpu ms', statistics.median(label_cpu))
print('median core cpu ms', statistics.median(core_cpu))
print('elapsed speedup x', statistics.median(label_elapsed)/statistics.median(core_elapsed))
print('cpu speedup x', statistics.median(label_cpu)/statistics.median(core_cpu))
PY

  xcrun simctl delete "$device" >/dev/null 2>&1 || true
  popd >/dev/null
}

run_side base "$OUT_BASE"
run_side head "$OUT_HEAD"

echo 'ENVIRONMENT'
sw_vers || true
xcodebuild -version || true
bun --version || true
python3 --version || true
xcrun simctl list runtimes | grep 'iOS 27' || true
xcrun simctl list devicetypes | grep 'iPhone 17' || true
