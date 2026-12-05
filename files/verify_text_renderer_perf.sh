#!/usr/bin/env bash
set -euo pipefail

ROOT=$(pwd)
BASE_DIR="$ROOT/.perf-base"
HEAD_DIR="$ROOT/.perf-head"
OUT_DIR="$ROOT/.perf-out"
DEVICE_NAME="Nitro UI Perf"
RUNTIME="com.apple.CoreSimulator.SimRuntime.iOS-27-0"
DEVTYPE="com.apple.CoreSimulator.SimDeviceType.iPhone-17"
PORT=19875

rm -rf "$BASE_DIR" "$HEAD_DIR" "$OUT_DIR"
mkdir -p "$BASE_DIR" "$HEAD_DIR" "$OUT_DIR"

cleanup() {
  set +e
  if [[ -n "${DEVICE:-}" ]]; then
    xcrun simctl shutdown "$DEVICE" >/dev/null 2>&1 || true
    xcrun simctl delete "$DEVICE" >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT

printf '== Environment ==\n'
sw_vers || true
xcodebuild -version || true
bun --version || true
python3 --version || true
uname -a || true
printf '\n'

printf '== Materialize base and head trees ==\n'
git worktree add "$BASE_DIR" base
ngit() { git -C "$1" "$@"; }
# Resolve PR head from current checkout state into a separate plain copy to avoid nested worktree issues.
rsync -a --delete --exclude '.git' ./ "$HEAD_DIR"/
cp -R .git "$HEAD_DIR/.git"

for TREE in "$BASE_DIR" "$HEAD_DIR"; do
  printf '\n== Install deps in %s ==\n' "$TREE"
  (cd "$TREE" && bun install --frozen-lockfile)
  printf '== Stage iOS harness workloads in %s ==\n' "$TREE"
  (cd "$TREE" && python3 scripts/performance/ios/harness/stage.py "$TREE")
done

printf '\n== Create simulator ==\n'
DEVICE=$(xcrun simctl create "$DEVICE_NAME" "$DEVTYPE" "$RUNTIME")
xcrun simctl boot "$DEVICE"
xcrun simctl bootstatus "$DEVICE" -b

build_and_install() {
  local TREE=$1
  local BUNDLE=$2
  local TAG=$3
  local LOG="$OUT_DIR/build-$TAG.log"
  printf '\n== Build Release example app: %s ==\n' "$TAG"
  (
    cd "$TREE/apps/example"
    export XCODE_XCCONFIG_FILE="$OUT_DIR/$TAG-sim.xcconfig"
    cat > "$XCODE_XCCONFIG_FILE" <<EOF
PRODUCT_BUNDLE_IDENTIFIER = $BUNDLE
CODE_SIGNING_ALLOWED = NO
CODE_SIGNING_REQUIRED = NO
CODE_SIGN_IDENTITY =
EOF
    bun run nitro-ui ios --release --build-only > "$LOG" 2>&1
  ) || { tail -100 "$LOG"; return 1; }
  APP=$(find "$TREE/apps/example/.nitro/ios/build/Release-iphonesimulator" -maxdepth 2 -name '*.app' | head -n 1)
  [[ -n "$APP" ]]
  xcrun simctl install "$DEVICE" "$APP"
}

build_and_install "$BASE_DIR" com.margelo.nitroui.example.base base
build_and_install "$HEAD_DIR" com.margelo.nitroui.example.head head

run_bundle() {
  local BUNDLE=$1
  local TAG=$2
  printf '\n== Run harness 3 launches: %s ==\n' "$TAG"
  python3 "$HEAD_DIR/scripts/performance/ios/harness/run.py" "$DEVICE" "$BUNDLE" "$OUT_DIR/$TAG"
}

run_bundle com.margelo.nitroui.example.base base
run_bundle com.margelo.nitroui.example.head head

printf '\n== Summaries ==\n'
python3 - <<'PY'
import json, pathlib, statistics
root = pathlib.Path('.perf-out')
for tag in ('base','head'):
    print(f'[{tag}]')
    vals = {'label_elapsed': [], 'label_cpu': [], 'core_elapsed': [], 'core_cpu': []}
    for path in sorted((root/tag).glob('launch-*.json')):
        report = json.loads(path.read_text())
        windows = {w['name']: w for w in report['windows']}
        vals['label_elapsed'].append(windows['text-update-label']['elapsedMs'])
        vals['label_cpu'].append(windows['text-update-label']['threadCpuMs'])
        vals['core_elapsed'].append(windows['text-update-core-text']['elapsedMs'])
        vals['core_cpu'].append(windows['text-update-core-text']['threadCpuMs'])
    for k,v in vals.items():
        print(k, 'n=', len(v), 'samples_ms=', v, 'median_ms=', statistics.median(v))
    if vals['label_elapsed'] and vals['core_elapsed']:
        ratio = statistics.median(vals['core_elapsed']) / statistics.median(vals['label_elapsed'])
        print('core_vs_label_elapsed_ratio=', ratio)
    if vals['label_cpu'] and vals['core_cpu']:
        ratio = statistics.median(vals['core_cpu']) / statistics.median(vals['label_cpu'])
        print('core_vs_label_cpu_ratio=', ratio)
    print()
print('environment:')
PY
printf '\n'
sw_vers || true
xcodebuild -version || true
xcrun simctl getenv "$DEVICE" SIMULATOR_MODEL_IDENTIFIER || true
xcrun simctl list devices "$DEVICE" || true
