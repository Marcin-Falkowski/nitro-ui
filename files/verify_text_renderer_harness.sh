#!/usr/bin/env bash
set -euo pipefail

ROOT=$(pwd)
BASE_DIR="$ROOT/base-checkout"
HEAD_DIR="$ROOT/head-checkout"
OUT="$ROOT/perf-out"
SIM_NAME="Nitro UI Perf"
DEVICE_TYPE="com.apple.CoreSimulator.SimDeviceType.iPhone-17"
RUNTIME="com.apple.CoreSimulator.SimRuntime.iOS-27-0"
PORT=19875

rm -rf "$OUT"
mkdir -p "$OUT"

setup_checkout() {
  local dir=$1
  pushd "$dir" >/dev/null
  bun install --frozen-lockfile
  python3 scripts/performance/ios/harness/stage.py .
  popd >/dev/null
}

build_app() {
  local dir=$1
  local log=$2
  pushd "$dir/apps/example" >/dev/null
  export XCODE_XCCONFIG_FILE="$OUT/simulator.xcconfig"
  cat > "$XCODE_XCCONFIG_FILE" <<'EOF'
CODE_SIGNING_ALLOWED = NO
CODE_SIGNING_REQUIRED = NO
CODE_SIGN_IDENTITY =
EOF
  bun run nitro-ui ios --release --build-only > "$log" 2>&1
  popd >/dev/null
}

bundle_id() {
  /usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "$1/apps/example/NitroUI Example/Info.plist"
}

run_side() {
  local side=$1
  local dir=$2
  local app_log="$OUT/${side}-build.log"
  local result_dir="$OUT/${side}-runs"
  build_app "$dir" "$app_log"
  local app="$dir/apps/example/ios/build/Build/Products/Release-iphonesimulator/NitroUI Example.app"
  xcrun simctl uninstall "$DEVICE" "$(bundle_id "$dir")" >/dev/null 2>&1 || true
  xcrun simctl install "$DEVICE" "$app" >/dev/null
  python3 "$dir/scripts/performance/ios/harness/run.py" "$DEVICE" "$(bundle_id "$dir")" "$result_dir"
}

summarize() {
  python3 - <<'PY'
import json, pathlib, statistics, platform, subprocess
root = pathlib.Path('perf-out')
workloads = ['text-update-label', 'text-update-core-text']
for side in ['base', 'head']:
    print(f'== {side} ==')
    launches = sorted((root / f'{side}-runs').glob('launch-*.json'))
    samples = {w: [] for w in workloads}
    cpu = {w: [] for w in workloads}
    for path in launches:
        report = json.loads(path.read_text())
        by_name = {w['name']: w for w in report['windows']}
        for w in workloads:
            samples[w].append(by_name[w]['elapsedMs'])
            cpu[w].append(by_name[w]['threadCpuMs'])
    for w in workloads:
        vals = samples[w]
        cpus = cpu[w]
        print(f'{w}: n={len(vals)} elapsed_ms={vals} median={statistics.median(vals):.1f} cpu_ms={cpus} cpu_median={statistics.median(cpus):.1f}')
    if all(samples[w] for w in workloads):
        ratio = statistics.median(samples['text-update-label']) / statistics.median(samples['text-update-core-text'])
        print(f'median speedup label/core-text: {ratio:.2f}x')
        delta = 100.0 * (1.0 - statistics.median(samples['text-update-core-text']) / statistics.median(samples['text-update-label']))
        print(f'median elapsed reduction: {delta:.1f}%')
print('environment:')
print('macOS', platform.mac_ver()[0])
print(subprocess.check_output(['sw_vers']).decode().strip())
print(subprocess.check_output(['xcodebuild','-version']).decode().strip())
print(subprocess.check_output(['bun','--version']).decode().strip())
print(subprocess.check_output(['python3','--version']).decode().strip())
print(subprocess.check_output(['xcrun','simctl','list','devices','available']).decode())
PY
}

setup_checkout "$BASE_DIR"
setup_checkout "$HEAD_DIR"

DEVICE=$(xcrun simctl create "$SIM_NAME" "$DEVICE_TYPE" "$RUNTIME")
trap 'xcrun simctl shutdown "$DEVICE" >/dev/null 2>&1 || true; xcrun simctl delete "$DEVICE" >/dev/null 2>&1 || true' EXIT
xcrun simctl boot "$DEVICE"
xcrun simctl bootstatus "$DEVICE" -b

run_side base "$BASE_DIR"
run_side head "$HEAD_DIR"
summarize
