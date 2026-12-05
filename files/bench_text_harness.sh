#!/usr/bin/env bash
set -euo pipefail

ROOT=$(pwd)
TMP=${TMPDIR:-/tmp}/nitro-ui-text-bench-$$
mkdir -p "$TMP"
DEVICE_NAME="Nitro UI Text Bench"
RUNTIME="com.apple.CoreSimulator.SimRuntime.iOS-27-0"
DEVTYPE="com.apple.CoreSimulator.SimDeviceType.iPhone-17"

cleanup() {
  set +e
  if [[ -n "${DEVICE:-}" ]]; then
    xcrun simctl shutdown "$DEVICE" >/dev/null 2>&1 || true
    xcrun simctl delete "$DEVICE" >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT

python3 scripts/performance/ios/harness/stage.py .

cd apps/example
bun install
export XCODE_XCCONFIG_FILE="$TMP/simulator.xcconfig"
echo 'ARCHS = arm64' > "$XCODE_XCCONFIG_FILE"
bun run nitro-ui ios --release --build-only > "$TMP/build.log" 2>&1 || { tail -100 "$TMP/build.log"; exit 1; }
APP="$ROOT/apps/example/.nitro/build/Build/Products/Release-iphonesimulator/NitroUI Example.app"
test -f "$APP/main.hbc"
BUNDLE_ID=$(/usr/libexec/PlistBuddy -c 'Print CFBundleIdentifier' "$APP/Info.plist")

DEVICE=$(xcrun simctl create "$DEVICE_NAME" "$DEVTYPE" "$RUNTIME")
xcrun simctl bootstatus "$DEVICE" -b
xcrun simctl install "$DEVICE" "$APP"

OUT="$TMP/harness"
python3 "$ROOT/scripts/performance/ios/harness/run.py" "$DEVICE" "$BUNDLE_ID" "$OUT"

python3 - <<'PY' "$OUT"
import json, pathlib, statistics, sys, platform, subprocess
out = pathlib.Path(sys.argv[1])
label_elapsed=[]; label_cpu=[]; core_elapsed=[]; core_cpu=[]
for p in sorted(out.glob('launch-*.json')):
    report=json.loads(p.read_text())
    wins={w['name']: w for w in report['windows']}
    label_elapsed.append(wins['text-update-label']['elapsedMs'])
    label_cpu.append(wins['text-update-label']['threadCpuMs'])
    core_elapsed.append(wins['text-update-core-text']['elapsedMs'])
    core_cpu.append(wins['text-update-core-text']['threadCpuMs'])

def summary(xs):
    return {
        'n': len(xs),
        'min': min(xs),
        'median': statistics.median(xs),
        'max': max(xs),
        'samples': xs,
    }
print('text-update-label elapsed ms', summary(label_elapsed))
print('text-update-label threadCpu ms', summary(label_cpu))
print('text-update-core-text elapsed ms', summary(core_elapsed))
print('text-update-core-text threadCpu ms', summary(core_cpu))
if label_elapsed and core_elapsed:
    print('elapsed speedup x', round(statistics.median(label_elapsed)/statistics.median(core_elapsed), 3))
if label_cpu and core_cpu:
    print('cpu speedup x', round(statistics.median(label_cpu)/statistics.median(core_cpu), 3))
print('sample_count', len(label_elapsed))
print('environment')
print('platform', platform.platform())
print('mac_ver', platform.mac_ver())
print('bun', subprocess.check_output(['bun','--version'], text=True).strip())
print('xcode', subprocess.check_output(['xcodebuild','-version'], text=True).strip().replace('\n',' | '))
print('sim_runtime', subprocess.check_output(['xcrun','simctl','list','runtimes','iOS','-j'], text=True)[:400])
PY