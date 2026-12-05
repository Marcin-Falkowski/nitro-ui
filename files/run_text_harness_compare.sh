#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 2 ]]; then
  echo "usage: $0 <base_checkout> <head_checkout>" >&2
  exit 2
fi

BASE=$(cd "$1" && pwd)
HEAD=$(cd "$2" && pwd)
ROOT=$(pwd)
OUT="$ROOT/text-harness-results"
rm -rf "$OUT"
mkdir -p "$OUT"

create_device() {
  xcrun simctl create "Nitro UI Harness" com.apple.CoreSimulator.SimDeviceType.iPhone-17 com.apple.CoreSimulator.SimRuntime.iOS-27-0
}

boot_wait() {
  local dev="$1"
  xcrun simctl boot "$dev" >/dev/null 2>&1 || true
  xcrun simctl bootstatus "$dev" -b
}

build_and_run() {
  local checkout="$1"
  local tag="$2"
  local dev="$3"
  local app_dir="$checkout/apps/example"
  local build_log="$OUT/${tag}-build.log"
  local run_dir="$OUT/${tag}-runs"

  python3 "$checkout/scripts/performance/ios/harness/stage.py" "$checkout"
  bun install --cwd "$checkout" --frozen-lockfile > "$OUT/${tag}-install.log" 2>&1
  export XCODE_XCCONFIG_FILE="$OUT/${tag}-simulator.xcconfig"
  cat > "$XCODE_XCCONFIG_FILE" <<'EOF'
CODE_SIGNING_ALLOWED = NO
CODE_SIGNING_REQUIRED = NO
CODE_SIGN_IDENTITY =
EOF
  (
    cd "$app_dir"
    bun run nitro-ui ios --release --build-only
  ) > "$build_log" 2>&1

  APP_PATH=$(find "$app_dir/.nitro/ios/build/Build/Products/Release-iphonesimulator" -maxdepth 1 -name '*.app' | head -n 1)
  if [[ -z "${APP_PATH:-}" ]]; then
    echo "missing built app for $tag" >&2
    tail -100 "$build_log" >&2 || true
    exit 1
  fi

  xcrun simctl uninstall "$dev" com.margelo.nitroui.example >/dev/null 2>&1 || true
  xcrun simctl install "$dev" "$APP_PATH"
  python3 "$checkout/scripts/performance/ios/harness/run.py" "$dev" com.margelo.nitroui.example "$run_dir"
}

extract_summary() {
  local run_dir="$1"
  python3 - "$run_dir" <<'PY'
import json, pathlib, statistics, sys
run_dir = pathlib.Path(sys.argv[1])
vals = {}
for path in sorted(run_dir.glob('launch-*.json')):
    report = json.loads(path.read_text())
    for w in report['windows']:
        vals.setdefault(w['name'], {'elapsedMs': [], 'threadCpuMs': []})
        vals[w['name']]['elapsedMs'].append(w['elapsedMs'])
        vals[w['name']]['threadCpuMs'].append(w['threadCpuMs'])
for name in ['text-update-label', 'text-update-core-text']:
    e = vals[name]['elapsedMs']
    c = vals[name]['threadCpuMs']
    print(f"{name}: n={len(e)} elapsedMs={e} median={statistics.median(e):.3f} cpuMs={c} medianCpu={statistics.median(c):.3f}")
if 'text-update-label' in vals and 'text-update-core-text' in vals:
    le = statistics.median(vals['text-update-label']['elapsedMs'])
    ce = statistics.median(vals['text-update-core-text']['elapsedMs'])
    lc = statistics.median(vals['text-update-label']['threadCpuMs'])
    cc = statistics.median(vals['text-update-core-text']['threadCpuMs'])
    print(f"speedup_elapsed={le/ce:.3f}x reduction_elapsed={(1 - ce/le)*100:.1f}%")
    print(f"speedup_cpu={lc/cc:.3f}x reduction_cpu={(1 - cc/lc)*100:.1f}%")
PY
}

DEV=$(create_device)
trap 'xcrun simctl delete "$DEV" >/dev/null 2>&1 || true' EXIT
boot_wait "$DEV"

build_and_run "$BASE" base "$DEV"
build_and_run "$HEAD" head "$DEV"

printf '\n== BASE ==\n'
extract_summary "$OUT/base-runs"
printf '\n== HEAD ==\n'
extract_summary "$OUT/head-runs"

printf '\nEnvironment\n'
sw_vers
xcodebuild -version
xcrun simctl list devices | grep "$DEV" || true
bun --version
python3 --version
uname -a
