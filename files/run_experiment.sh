#!/usr/bin/env bash
set -euo pipefail

ROOT=$(pwd)
OUT="$ROOT/perf-out"
APP="apps/example"
BUNDLE="margelo.nitro.example"
DEVICE_NAME="Nitro UI Harness"
RUNTIME="com.apple.CoreSimulator.SimRuntime.iOS-27-0"
DEVTYPE="com.apple.CoreSimulator.SimDeviceType.iPhone-17"

rm -rf "$OUT"
mkdir -p "$OUT"

printf '== Environment ==\n'
sw_vers || true
xcodebuild -version || true
xcrun simctl list runtimes | grep iOS || true
bun --version
python3 --version

printf '\n== Install deps ==\n'
bun install --frozen-lockfile

printf '\n== Stage harness workloads into example app ==\n'
python3 scripts/performance/ios/harness/stage.py "$ROOT"

printf '\n== Build release app ==\n'
bun run packages/nitro-ui-cli/src/cli.ts ios --root "$APP" --release --build-only > "$OUT/build.log" 2>&1 || { tail -100 "$OUT/build.log"; exit 1; }

APP_PATH=$(find "$HOME/Library/Developer/Xcode/DerivedData" -path "*Build/Products/Release-iphonesimulator/*.app" -name "NitroUIExample.app" | head -n 1)
if [[ -z "${APP_PATH:-}" ]]; then
  echo 'Could not find built NitroUIExample.app'
  exit 1
fi
printf 'Built app: %s\n' "$APP_PATH"

printf '\n== Create and boot simulator ==\n'
DEVICE=$(xcrun simctl create "$DEVICE_NAME" "$DEVTYPE" "$RUNTIME")
cleanup() {
  xcrun simctl shutdown "$DEVICE" >/dev/null 2>&1 || true
  xcrun simctl delete "$DEVICE" >/dev/null 2>&1 || true
}
trap cleanup EXIT
xcrun simctl boot "$DEVICE"
xcrun simctl bootstatus "$DEVICE" -b

printf '\n== Install app ==\n'
xcrun simctl install "$DEVICE" "$APP_PATH"

printf '\n== Run harness three times ==\n'
python3 scripts/performance/ios/harness/run.py "$DEVICE" "$BUNDLE" "$OUT/runs"

printf '\n== Summarize text workloads ==\n'
python3 - <<'PY'
import json, pathlib, statistics, platform, subprocess
root = pathlib.Path('perf-out/runs')
label = []
core = []
label_cpu = []
core_cpu = []
for p in sorted(root.glob('launch-*.json')):
    data = json.loads(p.read_text())
    windows = {w['name']: w for w in data['windows']}
    label.append(windows['text-update-label']['elapsedMs'])
    core.append(windows['text-update-core-text']['elapsedMs'])
    label_cpu.append(windows['text-update-label']['threadCpuMs'])
    core_cpu.append(windows['text-update-core-text']['threadCpuMs'])
print('samples', len(label))
print('elapsed_ms label', label)
print('elapsed_ms core-text', core)
print('thread_cpu_ms label', label_cpu)
print('thread_cpu_ms core-text', core_cpu)
print('median_elapsed_ms label', statistics.median(label))
print('median_elapsed_ms core-text', statistics.median(core))
print('median_thread_cpu_ms label', statistics.median(label_cpu))
print('median_thread_cpu_ms core-text', statistics.median(core_cpu))
print('speedup_elapsed_x', round(statistics.median(label)/statistics.median(core), 3))
print('speedup_cpu_x', round(statistics.median(label_cpu)/statistics.median(core_cpu), 3))
print('host', platform.platform())
print('bun', subprocess.check_output(['bun','--version'], text=True).strip())
print('xcode', subprocess.check_output(['xcodebuild','-version'], text=True).strip().replace('\n',' | '))
print('sim_device_type', 'iPhone 17')
print('sim_runtime', 'iOS 27.0')
PY
