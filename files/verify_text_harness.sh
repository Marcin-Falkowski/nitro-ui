#!/bin/bash
set -euo pipefail

ROOT=$(pwd)
OUT="$ROOT/perf-out"
BASE_APP="$OUT/base-app"
HEAD_APP="$OUT/head-app"
BASE_RES="$OUT/base-results"
HEAD_RES="$OUT/head-results"

rm -rf "$OUT"
mkdir -p "$OUT"

prepare_checkout() {
  local side="$1"
  local dest="$2"
  mkdir -p "$dest"
  rsync -a --delete "$ROOT/" "$dest/"
  python3 "$dest/scripts/performance/ios/harness/stage.py" "$dest"
  cd "$dest"
  bun install --frozen-lockfile
  export XCODE_XCCONFIG_FILE="$dest/simulator.xcconfig"
  printf 'CODE_SIGNING_ALLOWED = NO\nCODE_SIGNING_REQUIRED = NO\nCODE_SIGN_IDENTITY =\n' > "$XCODE_XCCONFIG_FILE"
  bun run nitro-ui ios --release --build-only
}

run_harness() {
  local dest="$1"
  local results="$2"
  local device_name="$3"
  cd "$dest"
  local bundle="com.margelo.nitroui.example"
  local device
  device=$(xcrun simctl create "$device_name" com.apple.CoreSimulator.SimDeviceType.iPhone-17 com.apple.CoreSimulator.SimRuntime.iOS-27-0)
  trap 'xcrun simctl delete "$device" >/dev/null 2>&1 || true' RETURN
  xcrun simctl boot "$device"
  xcrun simctl bootstatus "$device" -b
  app_path=$(find "$dest/apps/example/ios/build" -type d -name '*.app' | head -n 1)
  if [[ -z "${app_path:-}" ]]; then
    echo "Could not find built app in $dest/apps/example/ios/build" >&2
    exit 1
  fi
  xcrun simctl install "$device" "$app_path"
  python3 "$dest/scripts/performance/ios/harness/run.py" "$device" "$bundle" "$results"
  xcrun simctl delete "$device"
  trap - RETURN
}

prepare_checkout head "$HEAD_APP"
run_harness "$HEAD_APP" "$HEAD_RES" "Nitro UI Head"

prepare_checkout base "$BASE_APP"
run_harness "$BASE_APP" "$BASE_RES" "Nitro UI Base"

python3 - <<'PY'
import json, os, platform, statistics, subprocess
from pathlib import Path

root = Path('perf-out')

def collect(path):
    rows = {"text-update-label": [], "text-update-core-text": []}
    for file in sorted(Path(path).glob('launch-*.json')):
        report = json.loads(file.read_text())
        for window in report['windows']:
            if window['name'] in rows:
                rows[window['name']].append((window['elapsedMs'], window['threadCpuMs']))
    return rows

def summarize(name, rows):
    print(name)
    for workload, vals in rows.items():
        ems = [v[0] for v in vals]
        cms = [v[1] for v in vals]
        print(f"  {workload}: samples={len(vals)} elapsed_ms={ems} median_elapsed_ms={statistics.median(ems):.1f} cpu_ms={cms} median_cpu_ms={statistics.median(cms):.1f}")
    if rows['text-update-label'] and rows['text-update-core-text']:
        l = statistics.median([v[0] for v in rows['text-update-label']])
        c = statistics.median([v[0] for v in rows['text-update-core-text']])
        print(f"  speedup_vs_label: {l/c:.2f}x (elapsed median)")

head = collect(root/'head-results')
base = collect(root/'base-results')
summarize('HEAD', head)
summarize('BASE', base)
print('ENV')
print('  macOS:', platform.mac_ver()[0])
print('  bun:', subprocess.check_output(['bun','--version'], text=True).strip())
print('  python:', platform.python_version())
print('  xcode:', subprocess.check_output(['xcodebuild','-version'], text=True).strip().replace('\n',' | '))
print('  sim runtimes:')
print(subprocess.check_output(['xcrun','simctl','list','runtimes'], text=True).strip())
PY