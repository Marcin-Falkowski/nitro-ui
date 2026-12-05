#!/usr/bin/env bash
set -euo pipefail

ROOT=$(pwd)
OUT_DIR=${OUT_DIR:-"$ROOT/benchmark-out"}
APP_DIR="$ROOT/apps/example"
BUNDLE_ID=${BUNDLE_ID:-"com.margelo.nitroui.example"}
DEVICE_NAME=${DEVICE_NAME:-"Nitro UI Harness"}
RUNTIME=${RUNTIME:-"com.apple.CoreSimulator.SimRuntime.iOS-27-0"}
DEVICETYPE=${DEVICETYPE:-"com.apple.CoreSimulator.SimDeviceType.iPhone-17"}

mkdir -p "$OUT_DIR"

python3 "$ROOT/scripts/performance/ios/harness/stage.py" "$ROOT"

if [ ! -d node_modules ]; then
  bun install
fi

BUILD_LOG="$OUT_DIR/build.log"
export XCODE_XCCONFIG_FILE="$OUT_DIR/simulator.xcconfig"
printf 'EXCLUDED_ARCHS[sdk=iphonesimulator*]=arm64\n' > "$XCODE_XCCONFIG_FILE" || true

bun run packages/nitro-ui-cli/src/cli.ts ios --root "$APP_DIR" --release --build-only > "$BUILD_LOG" 2>&1 || {
  tail -100 "$BUILD_LOG"
  exit 1
}

if ! xcrun simctl list runtimes | grep -q 'iOS 27'; then
  echo 'Required iOS 27 simulator runtime is unavailable.' >&2
  exit 2
fi

DEVICE=$(xcrun simctl create "$DEVICE_NAME" "$DEVICETYPE" "$RUNTIME")
cleanup() {
  xcrun simctl shutdown "$DEVICE" >/dev/null 2>&1 || true
  xcrun simctl delete "$DEVICE" >/dev/null 2>&1 || true
}
trap cleanup EXIT
xcrun simctl boot "$DEVICE"
open -a Simulator >/dev/null 2>&1 || true
xcrun simctl bootstatus "$DEVICE" -b

APP_PATH=$(find "$APP_DIR/.nitro/ios/build" -path '*.app' | head -n 1)
if [ -z "$APP_PATH" ]; then
  echo 'Built .app not found.' >&2
  exit 1
fi

xcrun simctl install "$DEVICE" "$APP_PATH"

RAW_DIR="$OUT_DIR/raw"
mkdir -p "$RAW_DIR"
python3 "$ROOT/scripts/performance/ios/harness/run.py" "$DEVICE" "$BUNDLE_ID" "$RAW_DIR" | tee "$OUT_DIR/run.log"

python3 - <<'PY'
import json, pathlib, platform, statistics, subprocess
raw = pathlib.Path('benchmark-out/raw')
launches = sorted(raw.glob('launch-*.json'))
label_elapsed=[]; label_cpu=[]; core_elapsed=[]; core_cpu=[]
for p in launches:
    report=json.loads(p.read_text())
    windows={w['name']:w for w in report['windows']}
    le=windows['text-update-label']['elapsedMs']
    lc=windows['text-update-label']['threadCpuMs']
    ce=windows['text-update-core-text']['elapsedMs']
    cc=windows['text-update-core-text']['threadCpuMs']
    label_elapsed.append(le); label_cpu.append(lc); core_elapsed.append(ce); core_cpu.append(cc)
    print(f'{p.name}: label elapsed={le:.3f} ms cpu={lc:.3f} ms | core-text elapsed={ce:.3f} ms cpu={cc:.3f} ms')

def summary(name, xs):
    print(f'{name}: n={len(xs)} min={min(xs):.3f} median={statistics.median(xs):.3f} max={max(xs):.3f} ms')
summary('label elapsed', label_elapsed)
summary('core-text elapsed', core_elapsed)
summary('label cpu', label_cpu)
summary('core-text cpu', core_cpu)
print(f'elapsed speedup (median): {statistics.median(label_elapsed)/statistics.median(core_elapsed):.2f}x')
print(f'cpu speedup (median): {statistics.median(label_cpu)/statistics.median(core_cpu):.2f}x')
print('env:')
print('  macOS:', platform.platform())
print('  bun:', subprocess.check_output(['bun','--version'], text=True).strip())
print('  xcode:', subprocess.check_output(['xcodebuild','-version'], text=True).strip().replace('\n',' | '))
print('  simctl devices:')
print(subprocess.check_output(['xcrun','simctl','list','devices', 'available'], text=True))
PY