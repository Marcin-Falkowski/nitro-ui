#!/usr/bin/env bash
set -euo pipefail

ROOT=$(pwd)
OUT_DIR="${1:-$ROOT/bench-out}"
mkdir -p "$OUT_DIR"

echo "== Environment =="
sw_vers || true
xcodebuild -version || true
python3 --version || true
bun --version || true
node --version || true

APP="$ROOT/apps/example"
cd "$ROOT"

python3 scripts/performance/ios/harness/stage.py "$ROOT"
bun install --frozen-lockfile

BUILD_LOG="$OUT_DIR/build.log"
BUNDLE_ID="com.margelo.nitroui.example"

export XCODE_XCCONFIG_FILE="$OUT_DIR/simulator.xcconfig"
printf 'CODE_SIGNING_ALLOWED = NO\n' > "$XCODE_XCCONFIG_FILE"

bun run nitro-ui ios --release --build-only > "$BUILD_LOG" 2>&1 || { tail -100 "$BUILD_LOG"; exit 1; }

DEVICE=$(xcrun simctl create "Nitro UI Harness" com.apple.CoreSimulator.SimDeviceType.iPhone-17 com.apple.CoreSimulator.SimRuntime.iOS-27-0)
cleanup() {
  xcrun simctl delete "$DEVICE" >/dev/null 2>&1 || true
}
trap cleanup EXIT
xcrun simctl boot "$DEVICE"
open -a Simulator >/dev/null 2>&1 || true
xcrun simctl bootstatus "$DEVICE" -b

APP_PATH=$(find "$HOME/Library/Developer/Xcode/DerivedData" -path '*Build/Products/Release-iphonesimulator/*.app' | grep '/nitro-ui-example.app$' | head -n1)
if [[ -z "${APP_PATH:-}" ]]; then
  echo "Failed to locate built app"
  exit 1
fi

xcrun simctl install "$DEVICE" "$APP_PATH"
python3 scripts/performance/ios/harness/run.py "$DEVICE" "$BUNDLE_ID" "$OUT_DIR/raw"

python3 - <<'PY' "$OUT_DIR/raw"
import json, os, statistics, sys
raw = sys.argv[1]
label_elapsed=[]; label_cpu=[]; core_elapsed=[]; core_cpu=[]
launches=[]
for name in sorted(os.listdir(raw)):
    if not name.endswith('.json'): continue
    path=os.path.join(raw,name)
    with open(path) as f: report=json.load(f)
    launch_row={}
    for w in report['windows']:
        if w['name']=='text-update-label':
            label_elapsed.append(w['elapsedMs']); label_cpu.append(w['threadCpuMs'])
            launch_row['label_elapsed_ms']=w['elapsedMs']; launch_row['label_cpu_ms']=w['threadCpuMs']
        if w['name']=='text-update-core-text':
            core_elapsed.append(w['elapsedMs']); core_cpu.append(w['threadCpuMs'])
            launch_row['core_elapsed_ms']=w['elapsedMs']; launch_row['core_cpu_ms']=w['threadCpuMs']
    launches.append((name, launch_row))
print('== Per-launch text workload measurements ==')
for name,row in launches:
    print(name, row)
print('== Summary ==')
print(f'samples={len(label_elapsed)}')
print(f'label elapsed ms: min={min(label_elapsed):.3f} median={statistics.median(label_elapsed):.3f} max={max(label_elapsed):.3f}')
print(f'core-text elapsed ms: min={min(core_elapsed):.3f} median={statistics.median(core_elapsed):.3f} max={max(core_elapsed):.3f}')
print(f'label threadCpu ms: min={min(label_cpu):.3f} median={statistics.median(label_cpu):.3f} max={max(label_cpu):.3f}')
print(f'core-text threadCpu ms: min={min(core_cpu):.3f} median={statistics.median(core_cpu):.3f} max={max(core_cpu):.3f}')
med_label=statistics.median(label_elapsed); med_core=statistics.median(core_elapsed)
med_label_cpu=statistics.median(label_cpu); med_core_cpu=statistics.median(core_cpu)
print(f'elapsed speedup vs label: {med_label/med_core:.2f}x faster, change={(med_core-med_label)/med_label*100:.1f}%')
print(f'threadCpu speedup vs label: {med_label_cpu/med_core_cpu:.2f}x faster, change={(med_core_cpu-med_label_cpu)/med_label_cpu*100:.1f}%')
PY

echo "== Simulator =="
xcrun simctl list devices | grep "$DEVICE" || true
