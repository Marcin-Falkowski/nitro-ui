set -euo pipefail
ROOT=$(pwd)
BASE_DIR="$ROOT/base_checkout"
HEAD_DIR="$ROOT/head_checkout"

prepare_checkout() {
  local DIR="$1"
  cd "$DIR"
  python3 scripts/performance/ios/harness/stage.py "$DIR"
  bun install --frozen-lockfile
  export XCODE_XCCONFIG_FILE="$DIR/simulator.xcconfig"
  printf 'CODE_SIGNING_ALLOWED = NO\nCODE_SIGNING_REQUIRED = NO\nCODE_SIGN_IDENTITY =\n' > "$XCODE_XCCONFIG_FILE"
  bun run packages/nitro-ui-cli/src/cli.ts ios --root apps/example --release --build-only
}

run_checkout() {
  local DIR="$1"
  local OUT="$2"
  cd "$DIR"
  local DEVICE
  DEVICE=$(xcrun simctl create "NitroUI Harness $(basename "$DIR")" com.apple.CoreSimulator.SimDeviceType.iPhone-17 com.apple.CoreSimulator.SimRuntime.iOS-27-0)
  trap 'xcrun simctl delete "$DEVICE" >/dev/null 2>&1 || true' RETURN
  xcrun simctl boot "$DEVICE"
  xcrun simctl bootstatus "$DEVICE" -b
  python3 scripts/performance/ios/harness/run.py "$DEVICE" com.margelo.nitroui.example "$OUT"
  python3 - "$OUT" <<'PY'
import json, pathlib, statistics, sys
out = pathlib.Path(sys.argv[1])
label = []
core = []
for p in sorted(out.glob('launch-*.json')):
    report = json.loads(p.read_text())
    by = {w['name']: w for w in report['windows']}
    label.append(by['text-update-label']['elapsedMs'])
    core.append(by['text-update-core-text']['elapsedMs'])
print('samples', len(label))
print('label_elapsed_ms', label)
print('core_text_elapsed_ms', core)
print('label_median_ms', statistics.median(label))
print('core_text_median_ms', statistics.median(core))
print('speedup_x', statistics.median(label) / statistics.median(core))
PY
}

prepare_checkout "$BASE_DIR"
prepare_checkout "$HEAD_DIR"
run_checkout "$BASE_DIR" "$ROOT/results-base"
run_checkout "$HEAD_DIR" "$ROOT/results-head"

echo 'environment:'
sw_vers || true
xcodebuild -version || true
bun --version || true
python3 --version || true
xcrun simctl list runtimes | grep 'iOS 27' || true
