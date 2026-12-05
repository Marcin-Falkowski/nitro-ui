#!/usr/bin/env bash
set -euo pipefail
ROOT=$(pwd)
export CI=1
export NSUnbufferedIO=YES
export XCODE_XCCONFIG_FILE="$ROOT/simulator.xcconfig"
cat > "$XCODE_XCCONFIG_FILE" <<'EOF'
CODE_SIGNING_ALLOWED = NO
CODE_SIGNING_REQUIRED = NO
CODE_SIGN_IDENTITY =
DEVELOPMENT_TEAM =
EOF

python3 scripts/performance/ios/harness/stage.py "$ROOT"
bun install --frozen-lockfile
bun run nitro-ui ios --release --build-only > build.log 2>&1 || { tail -100 build.log; exit 1; }
APP_PATH=$(find "$ROOT/apps/example/.nitro/ios/build" -path '*Release-iphonesimulator/*.app' | head -n 1)
if [[ -z "${APP_PATH:-}" ]]; then
  echo 'Built app not found' >&2
  find "$ROOT/apps/example/.nitro/ios/build" -maxdepth 4 -type d | tail -50 >&2 || true
  exit 1
fi
DEVICE=$(xcrun simctl create "Nitro UI Harness" com.apple.CoreSimulator.SimDeviceType.iPhone-17 com.apple.CoreSimulator.SimRuntime.iOS-27-0)
cleanup() {
  xcrun simctl delete "$DEVICE" >/dev/null 2>&1 || true
}
trap cleanup EXIT
xcrun simctl boot "$DEVICE"
xcrun simctl bootstatus "$DEVICE" -b
xcrun simctl install "$DEVICE" "$APP_PATH"
BUNDLE_ID=$(/usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "$APP_PATH/Info.plist")
python3 scripts/performance/ios/harness/run.py "$DEVICE" "$BUNDLE_ID" harness-results
python3 - <<'PY'
import json, pathlib, statistics, platform, subprocess
root = pathlib.Path('harness-results')
launches = [json.loads(p.read_text()) for p in sorted(root.glob('launch-*.json'))]
by = {}
for report in launches:
    for w in report['windows']:
        by.setdefault(w['name'], {'elapsedMs': [], 'threadCpuMs': []})
        by[w['name']]['elapsedMs'].append(w['elapsedMs'])
        by[w['name']]['threadCpuMs'].append(w['threadCpuMs'])
for name, vals in by.items():
    print(name)
    for metric in ('elapsedMs', 'threadCpuMs'):
        xs = vals[metric]
        print(f"  {metric}: n={len(xs)} samples={xs} median={statistics.median(xs):.3f} ms")
label = by['text-update-label']['elapsedMs']
core = by['text-update-core-text']['elapsedMs']
print(f"elapsed reduction vs label: {(1 - statistics.median(core)/statistics.median(label))*100:.1f}%")
label_cpu = by['text-update-label']['threadCpuMs']
core_cpu = by['text-update-core-text']['threadCpuMs']
print(f"cpu reduction vs label: {(1 - statistics.median(core_cpu)/statistics.median(label_cpu))*100:.1f}%")
print('env:')
print('  macOS', platform.mac_ver()[0], platform.machine())
print('  Xcode', subprocess.check_output(['xcodebuild','-version'], text=True).strip().replace('\n',' | '))
print('  bun', subprocess.check_output(['bun','--version'], text=True).strip())
print('  node', subprocess.check_output(['node','--version'], text=True).strip())
print('  simulator runtime', subprocess.check_output(['xcrun','simctl','list','runtimes'], text=True).splitlines()[0])
print('  device type', 'iPhone 17 / iOS 27.0 simulator')
PY