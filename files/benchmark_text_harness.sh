#!/usr/bin/env bash
set -euo pipefail

ROOT=$(pwd)
OUT_DIR=${1:-benchmark-out}
mkdir -p "$OUT_DIR"

echo "== Environment =="
sw_vers || true
uname -a || true
xcodebuild -version || true
python3 --version || true
bun --version || true
node --version || true

if ! xcrun simctl list devicetypes | grep -q 'iPhone 17'; then
  echo "Missing iPhone 17 simulator device type" >&2
  exit 1
fi
runtime=$(xcrun simctl list runtimes | awk -F '[()]' '/iOS 27\./ && /available/ {print $2; exit}')
if [[ -z "${runtime:-}" ]]; then
  runtime=$(xcrun simctl list runtimes | awk -F '[()]' '/iOS 27-0/ && /available/ {print $2; exit}')
fi
if [[ -z "${runtime:-}" ]]; then
  echo "Missing available iOS 27 runtime" >&2
  exit 1
fi

device=$(xcrun simctl create "Nitro UI Text Bench" com.apple.CoreSimulator.SimDeviceType.iPhone-17 "$runtime")
cleanup() {
  xcrun simctl shutdown "$device" >/dev/null 2>&1 || true
  xcrun simctl delete "$device" >/dev/null 2>&1 || true
}
trap cleanup EXIT

xcrun simctl boot "$device"
xcrun simctl bootstatus "$device" -b

python3 scripts/performance/ios/harness/stage.py "$ROOT"
cd apps/example
bun install --frozen-lockfile

BUILD_LOG="$ROOT/$OUT_DIR/build.log"
bun run nitro-ui ios --release --build-only > "$BUILD_LOG" 2>&1 || { tail -100 "$BUILD_LOG"; exit 1; }
APP=$(find ~/Library/Developer/Xcode/DerivedData -path '*Build/Products/Release-iphonesimulator/NitroUI Example.app' | head -n 1)
if [[ -z "${APP:-}" ]]; then
  echo "Built app not found" >&2
  exit 1
fi
BUNDLE=$(/usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "$APP/Info.plist")
xcrun simctl install "$device" "$APP"
cd "$ROOT"

python3 scripts/performance/ios/harness/run.py "$device" "$BUNDLE" "$OUT_DIR/raw"

python3 - <<'PY' "$OUT_DIR/raw"
import json, pathlib, statistics, sys
raw = pathlib.Path(sys.argv[1])
workloads = ["text-update-label", "text-update-core-text"]
metrics = ["elapsedMs", "threadCpuMs"]
values = {w: {m: [] for m in metrics} for w in workloads}
for path in sorted(raw.glob('launch-*.json')):
    report = json.loads(path.read_text())
    by_name = {w['name']: w for w in report['windows']}
    for w in workloads:
        for m in metrics:
            values[w][m].append(by_name[w][m])
print('== Samples ==')
for w in workloads:
    print(w, 'sample_count=', len(values[w]['elapsedMs']))
    for m in metrics:
        xs = values[w][m]
        print(f'  {m}: samples={xs} median={statistics.median(xs):.3f} min={min(xs):.3f} max={max(xs):.3f} ms')
label = statistics.median(values['text-update-label']['elapsedMs'])
core = statistics.median(values['text-update-core-text']['elapsedMs'])
print(f'elapsed median ratio core/label={core/label:.3f} speedup={(label/core):.3f}x reduction={(1-core/label)*100:.1f}%')
label = statistics.median(values['text-update-label']['threadCpuMs'])
core = statistics.median(values['text-update-core-text']['threadCpuMs'])
print(f'cpu median ratio core/label={core/label:.3f} speedup={(label/core):.3f}x reduction={(1-core/label)*100:.1f}%')
PY