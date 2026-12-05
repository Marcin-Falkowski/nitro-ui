#!/usr/bin/env bash
set -euo pipefail

ROOT=$(pwd)
OUTDIR="${ROOT}/bench-out"
mkdir -p "$OUTDIR"

echo "== Environment =="
sw_vers || true
xcodebuild -version || true
bun --version || true
python3 --version || true
node --version || true

DEVICE_NAME="Nitro UI Bench"
RUNTIME="com.apple.CoreSimulator.SimRuntime.iOS-27-0"
DEVTYPE="com.apple.CoreSimulator.SimDeviceType.iPhone-17"

device=$(xcrun simctl create "$DEVICE_NAME" "$DEVTYPE" "$RUNTIME")
cleanup() {
  xcrun simctl delete "$device" >/dev/null 2>&1 || true
}
trap cleanup EXIT
xcrun simctl bootstatus "$device" -b

run_rev() {
  local rev="$1"
  local revdir="$OUTDIR/$rev"
  rm -rf "$revdir"
  mkdir -p "$revdir"

  git checkout "$rev"
  python3 scripts/performance/ios/harness/stage.py .
  bun install
  pushd apps/example >/dev/null
  echo 'ARCHS = arm64' > "$OUTDIR/simulator.xcconfig"
  export XCODE_XCCONFIG_FILE="$OUTDIR/simulator.xcconfig"
  bun run nitro-ui ios --release --build-only > "$revdir/build.log" 2>&1
  popd >/dev/null

  local app="apps/example/.nitro/build/Build/Products/Release-iphonesimulator/NitroUI Example.app"
  test -f "$app/main.hbc"
  local bundle
  bundle=$(/usr/libexec/PlistBuddy -c 'Print CFBundleIdentifier' "$app/Info.plist")
  xcrun simctl uninstall "$device" "$bundle" >/dev/null 2>&1 || true
  xcrun simctl install "$device" "$app"
  python3 scripts/performance/ios/harness/run.py "$device" "$bundle" "$revdir/harness" | tee "$revdir/run.txt"

  python3 - "$revdir/harness" "$rev" <<'PY'
import json, pathlib, statistics, sys
harness = pathlib.Path(sys.argv[1])
rev = sys.argv[2]
windows = {}
for p in sorted(harness.glob('launch-*.json')):
    report = json.loads(p.read_text())
    for w in report['windows']:
        windows.setdefault(w['name'], {'elapsedMs': [], 'threadCpuMs': []})
        windows[w['name']]['elapsedMs'].append(w['elapsedMs'])
        windows[w['name']]['threadCpuMs'].append(w['threadCpuMs'])
print(f'== {rev} ==')
for name in ['text-update-label', 'text-update-core-text']:
    e = windows[name]['elapsedMs']
    c = windows[name]['threadCpuMs']
    print(f'{name}: n={len(e)} elapsedMs={e} median={statistics.median(e):.3f} threadCpuMs={c} medianCpu={statistics.median(c):.3f}')
if 'text-update-label' in windows and 'text-update-core-text' in windows:
    le = statistics.median(windows['text-update-label']['elapsedMs'])
    ce = statistics.median(windows['text-update-core-text']['elapsedMs'])
    lc = statistics.median(windows['text-update-label']['threadCpuMs'])
    cc = statistics.median(windows['text-update-core-text']['threadCpuMs'])
    print(f'speedup_elapsed={le/ce:.2f}x speedup_cpu={lc/cc:.2f}x')
PY
}

# On base, stage only if the script exists there; the PR claim is about the new harness workload and renderer.
# This experiment is intended for the reviewed base and head checkouts provided by the runner.
run_rev base
run_rev head

echo "== Raw output directories =="
printf '%s\n' "$OUTDIR/base/harness" "$OUTDIR/head/harness"
