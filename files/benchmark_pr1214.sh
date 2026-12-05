set -euo pipefail
ROOT=$(pwd)
APP="$ROOT/apps/example"
OUT="$ROOT/bench-out"
mkdir -p "$OUT"

python3 scripts/performance/ios/harness/stage.py "$ROOT"
export XCODE_XCCONFIG_FILE="$OUT/simulator.xcconfig"
printf 'CODE_SIGNING_ALLOWED = NO\nCODE_SIGNING_REQUIRED = NO\nCODE_SIGN_IDENTITY =\n' > "$XCODE_XCCONFIG_FILE"

BUILD_LOG="$OUT/build.log"
bun run nitro-ui ios --release --build-only >"$BUILD_LOG" 2>&1 || { tail -100 "$BUILD_LOG"; exit 1; }

APP_BUNDLE=$(find "$APP/.nitro/ios/build" -path '*Release-iphonesimulator/*.app' | head -n1)
if [ -z "$APP_BUNDLE" ]; then
  echo 'Could not find built .app bundle' >&2
  exit 1
fi
PLIST="$APP_BUNDLE/Info.plist"
BUNDLE_ID=$(/usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "$PLIST")

device=$(xcrun simctl create 'Nitro UI Harness' com.apple.CoreSimulator.SimDeviceType.iPhone-17 com.apple.CoreSimulator.SimRuntime.iOS-27-0)
cleanup() {
  xcrun simctl shutdown "$device" >/dev/null 2>&1 || true
  xcrun simctl delete "$device" >/dev/null 2>&1 || true
}
trap cleanup EXIT
xcrun simctl boot "$device"
xcrun simctl bootstatus "$device" -b
xcrun simctl install "$device" "$APP_BUNDLE"

python3 scripts/performance/ios/harness/run.py "$device" "$BUNDLE_ID" "$OUT/raw"

python3 - <<'PY'
import json, os, platform, subprocess, statistics
from pathlib import Path
out = Path('bench-out/raw')
label_elapsed=[]; core_elapsed=[]; label_cpu=[]; core_cpu=[]
for path in sorted(out.glob('launch-*.json')):
    report=json.loads(path.read_text())
    wins={w['name']: w for w in report['windows']}
    label_elapsed.append(wins['text-update-label']['elapsedMs'])
    core_elapsed.append(wins['text-update-core-text']['elapsedMs'])
    label_cpu.append(wins['text-update-label']['threadCpuMs'])
    core_cpu.append(wins['text-update-core-text']['threadCpuMs'])
print('samples', len(label_elapsed))
print('label elapsed ms', label_elapsed)
print('core-text elapsed ms', core_elapsed)
print('label cpu ms', label_cpu)
print('core-text cpu ms', core_cpu)
print('median label elapsed ms', statistics.median(label_elapsed))
print('median core-text elapsed ms', statistics.median(core_elapsed))
print('median label cpu ms', statistics.median(label_cpu))
print('median core-text cpu ms', statistics.median(core_cpu))
print('env macOS', platform.mac_ver()[0])
print('env xcode', subprocess.check_output(['xcodebuild','-version'], text=True).strip().replace('\n',' | '))
print('env sim runtimes')
print(subprocess.check_output(['xcrun','simctl','list','runtimes'], text=True))
PY