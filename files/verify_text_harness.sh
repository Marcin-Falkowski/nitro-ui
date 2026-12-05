#!/usr/bin/env bash
set -euo pipefail

ROOT=$(pwd)
OUT="$ROOT/.perf-text-harness"
DEVICE_NAME="Nitro UI Text Harness"
RUNTIME="com.apple.CoreSimulator.SimRuntime.iOS-27-0"
DEVTYPE="com.apple.CoreSimulator.SimDeviceType.iPhone-17"
BUNDLE="com.margelo.nitro.example"

rm -rf "$OUT"
mkdir -p "$OUT"

printf 'Repository: %s\nRevision: %s\n' "$ROOT" "$(git rev-parse HEAD)"

if ! command -v bun >/dev/null; then
  echo 'bun not found' >&2
  exit 1
fi

bun install --frozen-lockfile

export XCODE_XCCONFIG_FILE="$OUT/simulator.xcconfig"
printf 'CODE_SIGNING_ALLOWED = NO\nCODE_SIGN_IDENTITY =\n' > "$XCODE_XCCONFIG_FILE"

BUILD_LOG="$OUT/build.log"
STAGE_LOG="$OUT/stage.log"
APP_BUILD_DIR="$HOME/Library/Developer/Xcode/DerivedData/NitroUI-Perf"

rm -rf "$APP_BUILD_DIR"

bun run nitro-ui ios --release --build-only > "$BUILD_LOG" 2>&1 || { tail -100 "$BUILD_LOG"; exit 1; }
python3 scripts/performance/ios/harness/stage.py . > "$STAGE_LOG" 2>&1 || { cat "$STAGE_LOG"; exit 1; }

DEVICE=$(xcrun simctl create "$DEVICE_NAME" "$DEVTYPE" "$RUNTIME")
cleanup() {
  xcrun simctl shutdown "$DEVICE" >/dev/null 2>&1 || true
  xcrun simctl delete "$DEVICE" >/dev/null 2>&1 || true
}
trap cleanup EXIT

xcrun simctl boot "$DEVICE"
xcrun simctl bootstatus "$DEVICE" -b

APP=$(find "$HOME/Library/Developer/Xcode/DerivedData" -path '*Build/Products/Release-iphonesimulator/NitroUI.app' | head -n1)
if [[ -z "$APP" || ! -d "$APP" ]]; then
  echo 'Built NitroUI.app not found under DerivedData' >&2
  exit 1
fi

xcrun simctl install "$DEVICE" "$APP"
python3 scripts/performance/ios/harness/run.py "$DEVICE" "$BUNDLE" "$OUT/results"

python3 - <<'PY'
import json, pathlib, statistics, platform, subprocess
out = pathlib.Path('.perf-text-harness/results')
label = []
core = []
for path in sorted(out.glob('launch-*.json')):
    report = json.loads(path.read_text())
    windows = {w['name']: w for w in report['windows']}
    label.append(windows['text-update-label']['elapsedMs'])
    core.append(windows['text-update-core-text']['elapsedMs'])
print('samples', len(label))
print('label_elapsed_ms', label)
print('core_text_elapsed_ms', core)
print('label_median_ms', statistics.median(label))
print('core_text_median_ms', statistics.median(core))
print('speedup_x', statistics.median(label) / statistics.median(core))
print('macos', platform.platform())
print('xcode', subprocess.check_output(['xcodebuild','-version'], text=True).strip().replace('\n', ' | '))
print('bun', subprocess.check_output(['bun','--version'], text=True).strip())
print('node', subprocess.check_output(['node','--version'], text=True).strip())
print('sim_runtime', subprocess.check_output(['xcrun','simctl','list','runtimes'], text=True).strip().splitlines()[:20])
PY
