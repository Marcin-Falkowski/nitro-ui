set -euo pipefail

ROOT="$(pwd)"
OUT="$ROOT/pr-text-harness-results"
mkdir -p "$OUT"

export XCODE_XCCONFIG_FILE="$OUT/simulator.xcconfig"
cat > "$XCODE_XCCONFIG_FILE" <<'EOF'
EXCLUDED_ARCHS[sdk=iphonesimulator*]=arm64
EOF

python3 scripts/performance/ios/harness/stage.py "$ROOT"

bun install --frozen-lockfile
bun run nitro-ui ios --release --build-only > "$OUT/build.log" 2>&1 || { tail -100 "$OUT/build.log"; exit 1; }

APP="$(find "$ROOT/apps/example/.nitro/ios/build" -path '*Release-iphonesimulator/*.app' | head -n 1)"
if [ -z "$APP" ]; then
  echo 'Could not find built .app bundle' >&2
  exit 1
fi

DEVICE="$(xcrun simctl create 'Nitro UI Harness' com.apple.CoreSimulator.SimDeviceType.iPhone-17 com.apple.CoreSimulator.SimRuntime.iOS-27-0)"
cleanup() {
  xcrun simctl delete "$DEVICE" >/dev/null 2>&1 || true
}
trap cleanup EXIT

xcrun simctl boot "$DEVICE"
xcrun simctl bootstatus "$DEVICE" -b
xcrun simctl install "$DEVICE" "$APP"
BUNDLE_ID="$({ /usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "$APP/Info.plist" 2>/dev/null || defaults read "$APP/Info" CFBundleIdentifier; } | tail -n 1)"

python3 scripts/performance/ios/harness/run.py "$DEVICE" "$BUNDLE_ID" "$OUT/raw"

python3 - <<'PY'
import json, pathlib, platform, subprocess
out = pathlib.Path('pr-text-harness-results/raw')
label = []
core = []
for path in sorted(out.glob('launch-*.json')):
    report = json.loads(path.read_text())
    by_name = {w['name']: w for w in report['windows']}
    label.append((by_name['text-update-label']['elapsedMs'], by_name['text-update-label']['threadCpuMs']))
    core.append((by_name['text-update-core-text']['elapsedMs'], by_name['text-update-core-text']['threadCpuMs']))
print('samples label/core:', len(label), len(core))
print('label elapsedMs/threadCpuMs:', label)
print('core-text elapsedMs/threadCpuMs:', core)
print('env:')
print('  macOS:', platform.platform())
print('  Xcode:', subprocess.check_output(['xcodebuild', '-version'], text=True).strip().replace('\n', ' | '))
print('  bun:', subprocess.check_output(['bun', '--version'], text=True).strip())
print('  node:', subprocess.check_output(['node', '--version'], text=True).strip())
print('  device runtime:', subprocess.check_output(['xcrun', 'simctl', 'list', 'devices', 'available', 'iPhone 17'], text=True).strip().splitlines()[:4])
PY