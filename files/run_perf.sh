#!/usr/bin/env bash
set -euo pipefail
ROOT=$(pwd)
export CI=1
export NSUnbufferedIO=YES

printf 'repo=%s\n' "$ROOT"
printf 'date=%s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)"
printf 'macOS=%s\n' "$(sw_vers -productVersion)"
printf 'Xcode=%s\n' "$(xcodebuild -version | tr '\n' '; ')"
printf 'Bun=%s\n' "$(bun --version)"
printf 'Python=%s\n' "$(python3 --version 2>&1)"

bun install --frozen-lockfile
python3 scripts/performance/ios/harness/stage.py --checkout "$ROOT"

build_log="$ROOT/.perf-build.log"
rm -f "$build_log"
bun run packages/nitro-ui-cli/src/cli.ts ios --root apps/example --release --build-only >"$build_log" 2>&1 || { tail -100 "$build_log"; exit 1; }

device=$(xcrun simctl create "Nitro UI Perf" com.apple.CoreSimulator.SimDeviceType.iPhone-17 com.apple.CoreSimulator.SimRuntime.iOS-27-0)
cleanup() {
  xcrun simctl shutdown "$device" >/dev/null 2>&1 || true
  xcrun simctl delete "$device" >/dev/null 2>&1 || true
}
trap cleanup EXIT
xcrun simctl boot "$device"
xcrun simctl bootstatus "$device" -b

app=$(find "$ROOT/apps/example" -path '*Release-iphonesimulator/*.app' -maxdepth 6 | head -n 1)
if [[ -z "${app:-}" ]]; then
  echo 'No built .app found' >&2
  exit 1
fi
bundle=$(/usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "$app/Info.plist")
xcrun simctl install "$device" "$app"

out="$ROOT/.perf-results"
rm -rf "$out"
python3 scripts/performance/ios/harness/run.py "$device" "$bundle" "$out"

python3 - <<'PY'
import json, pathlib, statistics
out = pathlib.Path('.perf-results')
launches = []
for p in sorted(out.glob('launch-*.json')):
    data = json.loads(p.read_text())
    wins = {w['name']: w for w in data['windows']}
    launches.append({
        'label_elapsed': wins['text-update-label']['elapsedMs'],
        'label_cpu': wins['text-update-label']['threadCpuMs'],
        'core_elapsed': wins['text-update-core-text']['elapsedMs'],
        'core_cpu': wins['text-update-core-text']['threadCpuMs'],
    })
print('samples=%d' % len(launches))
for i, s in enumerate(launches, 1):
    print('launch%d label elapsed=%.3fms cpu=%.3fms | core-text elapsed=%.3fms cpu=%.3fms | elapsed_speedup=%.2fx cpu_speedup=%.2fx' % (
        i, s['label_elapsed'], s['label_cpu'], s['core_elapsed'], s['core_cpu'],
        s['label_elapsed']/s['core_elapsed'], s['label_cpu']/s['core_cpu']))
print('median label elapsed=%.3fms' % statistics.median(s['label_elapsed'] for s in launches))
print('median core-text elapsed=%.3fms' % statistics.median(s['core_elapsed'] for s in launches))
print('median label cpu=%.3fms' % statistics.median(s['label_cpu'] for s in launches))
print('median core-text cpu=%.3fms' % statistics.median(s['core_cpu'] for s in launches))
PY

printf 'simulator_device=%s\n' "$device"
xcrun simctl list devices "$device"
