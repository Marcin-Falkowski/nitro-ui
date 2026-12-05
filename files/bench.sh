set -euo pipefail
ROOT=$(pwd)
OUT="$ROOT/bench-out"
rm -rf "$OUT"
mkdir -p "$OUT"

python3 scripts/performance/ios/harness/stage.py .
bun install

cd apps/example
export XCODE_XCCONFIG_FILE="$OUT/simulator.xcconfig"
echo 'ARCHS = arm64' > "$XCODE_XCCONFIG_FILE"
bun run nitro-ui ios --release --build-only > "$OUT/build.log" 2>&1 || { tail -100 "$OUT/build.log"; exit 1; }
cd "$ROOT"

APP="apps/example/.nitro/build/Build/Products/Release-iphonesimulator/NitroUI Example.app"
test -f "$APP/main.hbc"
BUNDLE_ID=$(/usr/libexec/PlistBuddy -c 'Print CFBundleIdentifier' "$APP/Info.plist")
DEVICE=$(xcrun simctl create "Nitro UI Harness" com.apple.CoreSimulator.SimDeviceType.iPhone-17 com.apple.CoreSimulator.SimRuntime.iOS-27-0)
cleanup() {
  xcrun simctl terminate "$DEVICE" "$BUNDLE_ID" >/dev/null 2>&1 || true
  xcrun simctl delete "$DEVICE" >/dev/null 2>&1 || true
}
trap cleanup EXIT
xcrun simctl bootstatus "$DEVICE" -b
xcrun simctl install "$DEVICE" "$APP"
python3 scripts/performance/ios/harness/run.py "$DEVICE" "$BUNDLE_ID" "$OUT/harness"
python3 - <<'PY'
import json, os, platform, subprocess, sys
from pathlib import Path
out = Path('bench-out/harness')
label_elapsed=[]
label_cpu=[]
core_elapsed=[]
core_cpu=[]
for p in sorted(out.glob('launch-*.json')):
    report=json.loads(p.read_text())
    wins={w['name']:w for w in report['windows']}
    label_elapsed.append(wins['text-update-label']['elapsedMs'])
    label_cpu.append(wins['text-update-label']['threadCpuMs'])
    core_elapsed.append(wins['text-update-core-text']['elapsedMs'])
    core_cpu.append(wins['text-update-core-text']['threadCpuMs'])
print('text-update-label elapsedMs samples:', label_elapsed)
print('text-update-core-text elapsedMs samples:', core_elapsed)
print('text-update-label threadCpuMs samples:', label_cpu)
print('text-update-core-text threadCpuMs samples:', core_cpu)
print('sample_count=3 per renderer')
print('representative_elapsed_ms label=%s core-text=%s' % (sorted(label_elapsed)[len(label_elapsed)//2], sorted(core_elapsed)[len(core_elapsed)//2]))
print('representative_thread_cpu_ms label=%s core-text=%s' % (sorted(label_cpu)[len(label_cpu)//2], sorted(core_cpu)[len(core_cpu)//2]))
print('pwd=%s' % os.getcwd())
print('bun=%s' % subprocess.check_output(['bun','--version'], text=True).strip())
print('python=%s' % sys.version.split()[0])
print('macos=%s' % platform.mac_ver()[0])
print('xcode=%s' % subprocess.check_output(['xcodebuild','-version'], text=True).strip().replace('\n',' | '))
print('sim_runtime=iOS-27-0 device_type=iPhone-17 build_mode=Release measurement=PerformanceAnalytics elapsedMs/threadCpuMs runner_class=iOS Release Harness')
PY
