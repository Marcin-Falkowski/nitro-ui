set -euo pipefail
ROOT=$(pwd)
OUT="$ROOT/perf-out"
rm -rf "$OUT"
mkdir -p "$OUT"

echo "== install deps =="
bun install --frozen-lockfile

echo "== prepare disposable harness app =="
python3 scripts/performance/ios/harness/stage.py "$ROOT"

echo "== build Release iOS example app =="
bun run packages/nitro-ui-cli/src/cli.ts ios --root apps/example --release --build-only > "$OUT/build.log" 2>&1 || { tail -100 "$OUT/build.log"; exit 1; }

echo "== create simulator =="
DEVICE=$(xcrun simctl create "NitroUI Perf" com.apple.CoreSimulator.SimDeviceType.iPhone-17 com.apple.CoreSimulator.SimRuntime.iOS-27-0)
printf '%s' "$DEVICE" > "$OUT/device.txt"
trap 'xcrun simctl delete "$DEVICE" >/dev/null 2>&1 || true' EXIT
xcrun simctl boot "$DEVICE"
xcrun simctl bootstatus "$DEVICE" -b

APP=$(find "$ROOT/apps/example/.nitro/ios/build/Build/Products/Release-iphonesimulator" -maxdepth 1 -name '*.app' | head -1)
if [ -z "${APP:-}" ]; then
  echo "Release app not found" >&2
  exit 1
fi
PLIST="$APP/Info.plist"
BUNDLE_ID=$(/usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "$PLIST")

echo "== install app =="
xcrun simctl install "$DEVICE" "$APP"

echo "== run 3 launches =="
python3 scripts/performance/ios/harness/run.py "$DEVICE" "$BUNDLE_ID" "$OUT/raw" | tee "$OUT/run.log"

echo "== summarize text workloads =="
python3 - <<'PY'
import json, pathlib, statistics, subprocess, platform
root = pathlib.Path('perf-out/raw')
label = []
core = []
label_cpu = []
core_cpu = []
for path in sorted(root.glob('launch-*.json')):
    report = json.loads(path.read_text())
    wins = {w['name']: w for w in report['windows']}
    label.append(wins['text-update-label']['elapsedMs'])
    core.append(wins['text-update-core-text']['elapsedMs'])
    label_cpu.append(wins['text-update-label']['threadCpuMs'])
    core_cpu.append(wins['text-update-core-text']['threadCpuMs'])

def fmt(xs):
    return f"n={len(xs)} samples={xs} median={statistics.median(xs):.3f} ms min={min(xs):.3f} ms max={max(xs):.3f} ms"
print('elapsed label     ', fmt(label))
print('elapsed core-text ', fmt(core))
print('cpu label         ', fmt(label_cpu))
print('cpu core-text     ', fmt(core_cpu))
if label and core:
    print(f"speedup_by_median_elapsed={statistics.median(label)/statistics.median(core):.3f}x")
    print(f"delta_median_elapsed_ms={statistics.median(label)-statistics.median(core):.3f}")
print('environment:')
print(subprocess.check_output(['sw_vers']).decode().strip())
print(subprocess.check_output(['xcodebuild', '-version']).decode().strip())
print(subprocess.check_output(['bun', '--version']).decode().strip())
print(subprocess.check_output(['python3', '--version']).decode().strip())
print(platform.platform())
PY