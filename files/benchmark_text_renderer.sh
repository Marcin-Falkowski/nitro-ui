#!/usr/bin/env bash
set -euo pipefail

root=$(pwd)
base_dir="$root/_perf_base"
head_dir="$root/_perf_head"
out_dir="$root/_perf_results"
rm -rf "$base_dir" "$head_dir" "$out_dir"
mkdir -p "$base_dir" "$head_dir" "$out_dir"

# Materialize base and head trees from the reviewed checkout without network fetches.
git archive --format=tar base | tar -xf - -C "$base_dir"
git archive --format=tar HEAD | tar -xf - -C "$head_dir"

run_one() {
  local side="$1"
  local checkout="$2"
  local bundle="com.margelo.nitroui.example"
  local app_dir="$checkout/apps/example"
  local report_dir="$out_dir/$side"
  mkdir -p "$report_dir"

  echo "== $side: staging iOS harness workloads =="
  python3 "$checkout/scripts/performance/ios/harness/stage.py" "$checkout"

  echo "== $side: bun install in example app =="
  (cd "$app_dir" && bun install --frozen-lockfile)

  echo "== $side: build release example app =="
  build_log="$report_dir/build.log"
  (
    cd "$checkout"
    export XCODE_XCCONFIG_FILE="$report_dir/simulator.xcconfig"
    cat > "$XCODE_XCCONFIG_FILE" <<'EOF'
CODE_SIGNING_ALLOWED = NO
CODE_SIGNING_REQUIRED = NO
CODE_SIGN_IDENTITY =
EOF
    bun run packages/nitro-ui-cli/src/cli.ts ios --root "$app_dir" --release --build-only
  ) > "$build_log" 2>&1

  app_path=$(find "$app_dir/ios/build" -path '*/Release-iphonesimulator/*.app' -name '*.app' | head -n 1)
  if [[ -z "${app_path:-}" ]]; then
    echo "Failed to locate built .app for $side" >&2
    tail -100 "$build_log" >&2 || true
    exit 1
  fi

  device=$(xcrun simctl create "NitroUI-$side" com.apple.CoreSimulator.SimDeviceType.iPhone-17 com.apple.CoreSimulator.SimRuntime.iOS-27-0)
  cleanup() {
    xcrun simctl shutdown "$device" >/dev/null 2>&1 || true
    xcrun simctl delete "$device" >/dev/null 2>&1 || true
  }
  trap cleanup RETURN
  xcrun simctl boot "$device"
  xcrun simctl bootstatus "$device" -b
  xcrun simctl install "$device" "$app_path"
  python3 "$checkout/scripts/performance/ios/harness/run.py" "$device" "$bundle" "$report_dir/runs" > "$report_dir/harness.txt"

  python3 - "$report_dir" <<'PY'
import json, pathlib, statistics, sys
report_dir = pathlib.Path(sys.argv[1]) / 'runs'
launches = []
for path in sorted(report_dir.glob('launch-*.json')):
    data = json.loads(path.read_text())
    windows = {w['name']: w for w in data['windows']}
    launch = {
        'label_elapsed': windows['text-update-label']['elapsedMs'],
        'label_cpu': windows['text-update-label']['threadCpuMs'],
        'core_elapsed': windows['text-update-core-text']['elapsedMs'],
        'core_cpu': windows['text-update-core-text']['threadCpuMs'],
    }
    launch['elapsed_speedup'] = launch['label_elapsed'] / launch['core_elapsed']
    launch['cpu_speedup'] = launch['label_cpu'] / launch['core_cpu']
    launches.append(launch)
print(json.dumps({
    'samples': len(launches),
    'launches': launches,
    'median_label_elapsed_ms': statistics.median(x['label_elapsed'] for x in launches),
    'median_core_elapsed_ms': statistics.median(x['core_elapsed'] for x in launches),
    'median_label_cpu_ms': statistics.median(x['label_cpu'] for x in launches),
    'median_core_cpu_ms': statistics.median(x['core_cpu'] for x in launches),
    'median_elapsed_speedup_x': statistics.median(x['elapsed_speedup'] for x in launches),
    'median_cpu_speedup_x': statistics.median(x['cpu_speedup'] for x in launches),
}, indent=2))
PY
}

run_one base "$base_dir"
run_one head "$head_dir"

echo '== environment =='
sw_vers
uname -a
xcodebuild -version
bun --version
python3 --version
xcrun simctl list runtimes | grep 'iOS 27'
