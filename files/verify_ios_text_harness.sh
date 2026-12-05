set -euo pipefail
ROOT=$(pwd)
OUT=${OUT:-$ROOT/.perf-ios-text}
APP_DIR="$ROOT/apps/example"
BUNDLE="com.margelo.nitroui.example"
rm -rf "$OUT"
mkdir -p "$OUT"

echo "== stage harness workloads =="
python3 scripts/performance/ios/harness/stage.py "$ROOT"

echo "== install deps =="
bun install --frozen-lockfile

echo "== build Release iOS app =="
bun run packages/nitro-ui-cli/src/cli.ts ios --root "$APP_DIR" --release --build-only > "$OUT/build.log" 2>&1 || { tail -100 "$OUT/build.log"; exit 1; }

echo "== create and boot simulator =="
RUNTIME=$(xcrun simctl list runtimes | awk -F '[()]' '/iOS 27/{print $2; exit}')
if [ -z "${RUNTIME:-}" ]; then
  RUNTIME=$(xcrun simctl list runtimes | awk -F '[()]' '/iOS 18/{print $2; exit}')
fi
if [ -z "${RUNTIME:-}" ]; then
  echo "No suitable iOS simulator runtime found" >&2
  exit 1
fi
DEVTYPE=$(xcrun simctl list devicetypes | awk -F '[()]' '/iPhone 17$/{print $2; exit}')
if [ -z "${DEVTYPE:-}" ]; then
  DEVTYPE=$(xcrun simctl list devicetypes | awk -F '[()]' '/iPhone 16 Pro$/{print $2; exit}')
fi
if [ -z "${DEVTYPE:-}" ]; then
  DEVTYPE=$(xcrun simctl list devicetypes | awk -F '[()]' '/iPhone 15 Pro$/{print $2; exit}')
fi
if [ -z "${DEVTYPE:-}" ]; then
  echo "No suitable iPhone simulator device type found" >&2
  exit 1
fi
DEVICE=$(xcrun simctl create "NitroUI Text Perf" "$DEVTYPE" "$RUNTIME")
cleanup() {
  xcrun simctl delete "$DEVICE" >/dev/null 2>&1 || true
}
trap cleanup EXIT
xcrun simctl boot "$DEVICE"
xcrun simctl bootstatus "$DEVICE" -b

echo "== install built app =="
APP=$(find "$APP_DIR/.nitro/ios/build/Build/Products" -path '*Release-iphonesimulator/*.app' | head -n 1)
if [ -z "${APP:-}" ]; then
  echo "Built .app not found" >&2
  find "$APP_DIR/.nitro/ios/build/Build/Products" -maxdepth 3 -type d | sed -n '1,50p'
  exit 1
fi
xcrun simctl install "$DEVICE" "$APP"

echo "== run harness 3 launches =="
python3 scripts/performance/ios/harness/run.py "$DEVICE" "$BUNDLE" "$OUT/raw"

echo "== summarize text workload =="
python3 - <<'PY'
import json, os, platform, subprocess, statistics
from pathlib import Path
out = Path(os.environ.get('OUT', '.perf-ios-text')) / 'raw'
label_e=[]; label_cpu=[]; core_e=[]; core_cpu=[]
for path in sorted(out.glob('launch-*.json')):
    data=json.loads(path.read_text())
    windows={w['name']:w for w in data['windows']}
    label=windows['text-update-label']
    core=windows['text-update-core-text']
    label_e.append(label['elapsedMs']); label_cpu.append(label['threadCpuMs'])
    core_e.append(core['elapsedMs']); core_cpu.append(core['threadCpuMs'])
    print(f"{path.name}: label elapsed {label['elapsedMs']:.2f} ms cpu {label['threadCpuMs']:.2f} ms | core-text elapsed {core['elapsedMs']:.2f} ms cpu {core['threadCpuMs']:.2f} ms")
print(f"samples={len(label_e)}")
print(f"label elapsed ms: min={min(label_e):.2f} median={statistics.median(label_e):.2f} max={max(label_e):.2f}")
print(f"core-text elapsed ms: min={min(core_e):.2f} median={statistics.median(core_e):.2f} max={max(core_e):.2f}")
print(f"label threadCpu ms: min={min(label_cpu):.2f} median={statistics.median(label_cpu):.2f} max={max(label_cpu):.2f}")
print(f"core-text threadCpu ms: min={min(core_cpu):.2f} median={statistics.median(core_cpu):.2f} max={max(core_cpu):.2f}")
print('env:')
print(subprocess.check_output(['sw_vers']).decode(), end='')
print(subprocess.check_output(['xcodebuild','-version']).decode(), end='')
print(subprocess.check_output(['bun','--version']).decode(), end='')
print(platform.platform())
PY