set -euo pipefail
ROOT=$(pwd)
OUT=${OUT:-$ROOT/perf-out}
APP_BUNDLE=com.margelo.nitroui.example
DEVICE_NAME="Nitro UI Harness"
RUNTIME="com.apple.CoreSimulator.SimRuntime.iOS-27-0"
DEVTYPE="com.apple.CoreSimulator.SimDeviceType.iPhone-17"

rm -rf "$OUT"
mkdir -p "$OUT"

printf 'repo=%s\n' "$ROOT"
printf 'date=%s\n' "$(date -u +%FT%TZ)"
printf 'sw_vers:\n'; sw_vers || true
printf 'xcodebuild:\n'; xcodebuild -version || true
printf 'bun=%s\n' "$(bun --version)"
printf 'python=%s\n' "$(python3 --version 2>&1)"
printf 'sim runtimes:\n'; xcrun simctl list runtimes | sed -n '1,80p'

python3 scripts/performance/ios/harness/stage.py "$ROOT"

export XCODE_XCCONFIG_FILE="$OUT/simulator.xcconfig"
printf 'EXCLUDED_ARCHS[sdk=iphonesimulator*] = arm64\n' > "$XCODE_XCCONFIG_FILE"

bun install --frozen-lockfile
bun run nitro-ui ios --release --build-only > "$OUT/build.log" 2>&1 || { tail -100 "$OUT/build.log"; exit 1; }

APP=$(find "$ROOT/apps/example/ios/build" -name '*.app' | head -n 1)
test -n "$APP"
printf 'app=%s\n' "$APP"

DEVICE=$(xcrun simctl create "$DEVICE_NAME" "$DEVTYPE" "$RUNTIME")
cleanup() {
  xcrun simctl shutdown "$DEVICE" >/dev/null 2>&1 || true
  xcrun simctl delete "$DEVICE" >/dev/null 2>&1 || true
}
trap cleanup EXIT
xcrun simctl boot "$DEVICE"
xcrun simctl bootstatus "$DEVICE" -b
xcrun simctl install "$DEVICE" "$APP"
python3 scripts/performance/ios/harness/run.py "$DEVICE" "$APP_BUNDLE" "$OUT/raw" | tee "$OUT/run.txt"

python3 - <<'PY'
import json, pathlib, statistics, platform, subprocess
out = pathlib.Path('perf-out/raw')
label_e=[]; label_cpu=[]; core_e=[]; core_cpu=[]
for p in sorted(out.glob('launch-*.json')):
    report=json.loads(p.read_text())
    wins={w['name']: w for w in report['windows']}
    le=wins['text-update-label']; ce=wins['text-update-core-text']
    label_e.append(le['elapsedMs']); label_cpu.append(le['threadCpuMs'])
    core_e.append(ce['elapsedMs']); core_cpu.append(ce['threadCpuMs'])
print('samples', len(label_e))
print('label elapsed ms', label_e)
print('core-text elapsed ms', core_e)
print('label threadCpu ms', label_cpu)
print('core-text threadCpu ms', core_cpu)
print('median label elapsed ms', statistics.median(label_e))
print('median core elapsed ms', statistics.median(core_e))
print('median label cpu ms', statistics.median(label_cpu))
print('median core cpu ms', statistics.median(core_cpu))
print('elapsed speedup x', statistics.median(label_e)/statistics.median(core_e))
print('cpu speedup x', statistics.median(label_cpu)/statistics.median(core_cpu))
print('host', platform.platform())
print('xcode', subprocess.check_output(['xcodebuild','-version'], text=True).strip().replace('\n',' | '))
print('bun', subprocess.check_output(['bun','--version'], text=True).strip())
print('sim devices')
print(subprocess.check_output(['xcrun','simctl','list','devices'], text=True))
PY