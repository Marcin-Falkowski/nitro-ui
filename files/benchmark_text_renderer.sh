#!/usr/bin/env bash
set -euo pipefail

ROOT=$(pwd)
OUT_DIR=${OUT_DIR:-"$ROOT/.perf-text-renderer"}
APP_ROOT="$ROOT/apps/example"
DEVICE_NAME="Nitro UI Harness"
DEVICE_TYPE="com.apple.CoreSimulator.SimDeviceType.iPhone-17"
RUNTIME="com.apple.CoreSimulator.SimRuntime.iOS-27-0"
BUNDLE="com.margelo.nitroui.example"
REPORT_SERVER_PORT=19875

mkdir -p "$OUT_DIR"

echo "== Environment =="
uname -a
sw_vers || true
xcodebuild -version
bun --version
python3 --version

if [ ! -d "$APP_ROOT" ]; then
  echo "Expected example app at $APP_ROOT" >&2
  exit 1
fi

cleanup() {
  set +e
  if [ -n "${DEVICE:-}" ]; then
    xcrun simctl shutdown "$DEVICE" >/dev/null 2>&1 || true
    xcrun simctl delete "$DEVICE" >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT

python3 scripts/performance/ios/harness/stage.py "$ROOT"

DEVICE=$(xcrun simctl create "$DEVICE_NAME" "$DEVICE_TYPE" "$RUNTIME")
xcrun simctl boot "$DEVICE"
xcrun simctl bootstatus "$DEVICE" -b

export XCODE_XCCONFIG_FILE="$OUT_DIR/simulator.xcconfig"
cat > "$XCODE_XCCONFIG_FILE" <<'EOF'
CODE_SIGNING_ALLOWED = NO
CODE_SIGNING_REQUIRED = NO
CODE_SIGN_IDENTITY =
EOF

BUILD_LOG="$OUT_DIR/build.log"
bun run nitro-ui ios --release --build-only > "$BUILD_LOG" 2>&1 || { tail -100 "$BUILD_LOG"; exit 1; }

APP_PATH=$(find "$APP_ROOT/.nitro/ios/build" -type d -name "*.app" | head -n 1)
if [ -z "$APP_PATH" ]; then
  echo "Could not find built .app under $APP_ROOT/.nitro/ios/build" >&2
  exit 1
fi

xcrun simctl install "$DEVICE" "$APP_PATH"

RUN_DIR="$OUT_DIR/run"
python3 scripts/performance/ios/harness/run.py "$DEVICE" "$BUNDLE" "$RUN_DIR"

python3 - <<'PY' "$RUN_DIR"
import json, pathlib, statistics, sys
run_dir = pathlib.Path(sys.argv[1])
label_elapsed = []
label_cpu = []
core_elapsed = []
core_cpu = []
for path in sorted(run_dir.glob('launch-*.json')):
    report = json.loads(path.read_text())
    windows = {w['name']: w for w in report['windows']}
    label_elapsed.append(windows['text-update-label']['elapsedMs'])
    label_cpu.append(windows['text-update-label']['threadCpuMs'])
    core_elapsed.append(windows['text-update-core-text']['elapsedMs'])
    core_cpu.append(windows['text-update-core-text']['threadCpuMs'])
print('samples', len(label_elapsed))
print('label elapsed ms', label_elapsed)
print('core-text elapsed ms', core_elapsed)
print('label threadCpu ms', label_cpu)
print('core-text threadCpu ms', core_cpu)
print('median label elapsed ms', statistics.median(label_elapsed))
print('median core-text elapsed ms', statistics.median(core_elapsed))
print('median label threadCpu ms', statistics.median(label_cpu))
print('median core-text threadCpu ms', statistics.median(core_cpu))
print('elapsed speedup x', statistics.median(label_elapsed) / statistics.median(core_elapsed))
print('threadCpu speedup x', statistics.median(label_cpu) / statistics.median(core_cpu))
PY

echo "app_path=$APP_PATH"
echo "device=$DEVICE"
xcrun simctl getenv "$DEVICE" SIMULATOR_DEVICE_NAME || true
xcrun simctl list devices "$DEVICE" || true
