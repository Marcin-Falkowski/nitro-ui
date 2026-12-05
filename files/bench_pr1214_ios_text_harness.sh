#!/usr/bin/env bash
set -euo pipefail

ROOT=$(pwd)
OUT=${OUT_DIR:-$ROOT/.bench-pr1214-ios-text}
APP="$ROOT/apps/example"
DERIVED="$OUT/DerivedData"
REPORTS="$OUT/reports"
BASE_REPORTS="$REPORTS/base"
HEAD_REPORTS="$REPORTS/head"
BUNDLE="com.margelo.nitro-ui-example"
DEVICE_NAME="NitroUI PR1214 Harness"
RUNTIME="com.apple.CoreSimulator.SimRuntime.iOS-27-0"
DEVTYPE="com.apple.CoreSimulator.SimDeviceType.iPhone-17"

rm -rf "$OUT"
mkdir -p "$OUT" "$DERIVED" "$REPORTS"

echo "== staging workloads =="
python3 scripts/performance/ios/harness/stage.py "$ROOT"

booted=$(xcrun simctl list devices booted -j)
if ! python3 - <<'PY' >/dev/null 2>&1
import json,sys
j=json.load(sys.stdin)
print(any(j.get('devices',{}).values()))
PY
then :; fi

DEVICE=$(xcrun simctl create "$DEVICE_NAME" "$DEVTYPE" "$RUNTIME")
cleanup() {
  xcrun simctl terminate "$DEVICE" "$BUNDLE" >/dev/null 2>&1 || true
  xcrun simctl shutdown "$DEVICE" >/dev/null 2>&1 || true
  xcrun simctl delete "$DEVICE" >/dev/null 2>&1 || true
}
trap cleanup EXIT
xcrun simctl boot "$DEVICE"
open -a Simulator >/dev/null 2>&1 || true
xcrun simctl bootstatus "$DEVICE" -b

build_one() {
  local side=$1
  local conf=$2
  local log="$OUT/build-$side.log"
  echo "== build $side =="
  if [[ "$side" == "head" ]]; then
    bun run nitro-ui ios --release --build-only >"$log" 2>&1
  else
    git checkout --force --quiet "$BASE_SHA"
    python3 scripts/performance/ios/harness/stage.py "$ROOT"
    bun run nitro-ui ios --release --build-only >"$log" 2>&1
    git checkout --force --quiet "$HEAD_SHA"
    python3 scripts/performance/ios/harness/stage.py "$ROOT"
  fi
}

install_and_run() {
  local side=$1
  local report_dir=$2
  mkdir -p "$report_dir"
  APP_PATH=$(find "$APP/.nitro/ios/build/Build/Products/Release-iphonesimulator" -maxdepth 1 -name '*.app' | head -n 1)
  xcrun simctl uninstall "$DEVICE" "$BUNDLE" >/dev/null 2>&1 || true
  xcrun simctl install "$DEVICE" "$APP_PATH"
  python3 scripts/performance/ios/harness/run.py "$DEVICE" "$BUNDLE" "$report_dir"
}

HEAD_SHA=$(git rev-parse HEAD)
BASE_SHA=$(git rev-parse HEAD^)

build_one head release
install_and_run head "$HEAD_REPORTS"

build_one base release
install_and_run base "$BASE_REPORTS"

git checkout --force --quiet "$HEAD_SHA"
python3 scripts/performance/ios/harness/stage.py "$ROOT"

python3 - <<'PY'
import json, pathlib, platform, subprocess, statistics
root = pathlib.Path('.bench-pr1214-ios-text/reports')
for side in ['base','head']:
    vals = {'text-update-label': [], 'text-update-core-text': []}
    cpu = {'text-update-label': [], 'text-update-core-text': []}
    for p in sorted((root/side).glob('launch-*.json')):
        report = json.loads(p.read_text())
        for w in report['windows']:
            if w['name'] in vals:
                vals[w['name']].append(w['elapsedMs'])
                cpu[w['name']].append(w['threadCpuMs'])
    print(side)
    for name in ['text-update-label','text-update-core-text']:
        arr = vals[name]
        carr = cpu[name]
        print(f"  {name}: n={len(arr)} elapsed_ms={arr} median={statistics.median(arr):.2f} cpu_ms={carr} cpu_median={statistics.median(carr):.2f}")
print('env')
print('  macOS:', platform.platform())
print('  Xcode:', subprocess.check_output(['xcodebuild','-version'], text=True).strip().replace('\n',' | '))
print('  Bun:', subprocess.check_output(['bun','--version'], text=True).strip())
print('  node:', subprocess.check_output(['node','--version'], text=True).strip())
print('  device:', subprocess.check_output(['xcrun','simctl','list','devices'], text=True).splitlines()[0])
PY
