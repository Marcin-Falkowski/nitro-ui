#!/usr/bin/env bash
set -euo pipefail

ROOT=$(pwd)
BASE_DIR="$ROOT/_perf_base"
HEAD_DIR="$ROOT"
OUT="$ROOT/_perf_out"
DEVICE_NAME="Nitro UI Harness"
RUNTIME="com.apple.CoreSimulator.SimRuntime.iOS-27-0"
DEVICE_TYPE="com.apple.CoreSimulator.SimDeviceType.iPhone-17"
BUNDLE="margelo.nitroui.example"

rm -rf "$OUT"
mkdir -p "$OUT"

print_json_summary() {
  python3 - "$1" "$2" <<'PY'
import json, pathlib, statistics, sys
label = []
core = []
for p in sorted(pathlib.Path(sys.argv[1]).glob('launch-*.json')):
    report = json.loads(p.read_text())
    by = {w['name']: w for w in report['windows']}
    label.append((by['text-update-label']['elapsedMs'], by['text-update-label']['threadCpuMs']))
    core.append((by['text-update-core-text']['elapsedMs'], by['text-update-core-text']['threadCpuMs']))
print(sys.argv[2])
print('  samples=', len(label))
print('  label elapsed ms=', [round(x[0],3) for x in label])
print('  label cpu ms    =', [round(x[1],3) for x in label])
print('  core elapsed ms =', [round(x[0],3) for x in core])
print('  core cpu ms     =', [round(x[1],3) for x in core])
print('  median label elapsed ms=', round(statistics.median(x[0] for x in label),3))
print('  median core elapsed ms =', round(statistics.median(x[0] for x in core),3))
print('  median label cpu ms    =', round(statistics.median(x[1] for x in label),3))
print('  median core cpu ms     =', round(statistics.median(x[1] for x in core),3))
PY
}

build_and_stage() {
  local SRC=$1
  local TAG=$2
  pushd "$SRC" >/dev/null
  bun install --frozen-lockfile
  python3 scripts/performance/ios/harness/stage.py --checkout "$SRC"
  export XCODE_XCCONFIG_FILE="$OUT/${TAG}-simulator.xcconfig"
  cat > "$XCODE_XCCONFIG_FILE" <<'EOF'
CODE_SIGNING_ALLOWED = NO
CODE_SIGNING_REQUIRED = NO
CODE_SIGN_IDENTITY =
EOF
  bun run nitro-ui ios --release --build-only > "$OUT/${TAG}-build.log" 2>&1
  popd >/dev/null
}

run_harness() {
  local SRC=$1
  local TAG=$2
  local APP="$SRC/apps/example/ios/build/Build/Products/Release-iphonesimulator/NitroUI Example.app"
  xcrun simctl uninstall booted "$BUNDLE" >/dev/null 2>&1 || true
  xcrun simctl install booted "$APP"
  python3 "$SRC/scripts/performance/ios/harness/run.py" booted "$BUNDLE" "$OUT/$TAG" | tee "$OUT/${TAG}-runs.txt"
}

if [[ ! -d "$BASE_DIR/.git" ]]; then
  echo "Missing base checkout at $BASE_DIR" >&2
  exit 2
fi

xcrun simctl shutdown all >/dev/null 2>&1 || true
DEVICE=$(xcrun simctl create "$DEVICE_NAME" "$DEVICE_TYPE" "$RUNTIME")
trap 'xcrun simctl delete "$DEVICE" >/dev/null 2>&1 || true' EXIT
xcrun simctl boot "$DEVICE"
xcrun simctl bootstatus "$DEVICE" -b
open -a Simulator >/dev/null 2>&1 || true

build_and_stage "$BASE_DIR" base
build_and_stage "$HEAD_DIR" head

run_harness "$BASE_DIR" base
run_harness "$HEAD_DIR" head

print_json_summary "$OUT/base" BASE
print_json_summary "$OUT/head" HEAD

echo 'ENVIRONMENT'
uname -a
sw_vers
xcodebuild -version
bun --version
python3 --version
xcrun simctl getenv booted SIMULATOR_MODEL_IDENTIFIER || true
xcrun simctl list devices | grep -A1 "$DEVICE_NAME" || true
