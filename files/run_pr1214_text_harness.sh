#!/usr/bin/env bash
set -euo pipefail

ROOT=$(pwd)
BASE_DIR="$ROOT/_perf_base"
HEAD_DIR="$ROOT/_perf_head"
DEVICE_NAME="Nitro UI Harness Perf"
RUNTIME="com.apple.CoreSimulator.SimRuntime.iOS-27-0"
DEVTYPE="com.apple.CoreSimulator.SimDeviceType.iPhone-17"

echo "== Environment =="
uname -a
sw_vers
xcodebuild -version
bun --version
python3 --version
node --version || true

rm -rf "$BASE_DIR" "$HEAD_DIR"
mkdir -p "$BASE_DIR" "$HEAD_DIR"

echo "== Export base and head checkouts =="
git archive base | tar -x -C "$BASE_DIR"
git archive HEAD | tar -x -C "$HEAD_DIR"

setup_checkout() {
  local DIR="$1"
  echo "== Setup $DIR =="
  cd "$DIR"
  bun install --frozen-lockfile
  python3 scripts/performance/ios/harness/stage.py .
  export XCODE_XCCONFIG_FILE="$DIR/simulator.xcconfig"
  cat > "$XCODE_XCCONFIG_FILE" <<'EOF'
CODE_SIGNING_ALLOWED = NO
CODE_SIGNING_REQUIRED = NO
CODE_SIGN_IDENTITY =
EOF
  bun run packages/nitro-ui-cli/src/cli.ts ios --release --build-only > build.log 2>&1 || { tail -100 build.log; exit 1; }
}

setup_checkout "$BASE_DIR"
setup_checkout "$HEAD_DIR"

cd "$ROOT"

echo "== Create and boot simulator =="
DEVICE=$(xcrun simctl create "$DEVICE_NAME" "$DEVTYPE" "$RUNTIME")
cleanup() {
  xcrun simctl shutdown "$DEVICE" || true
  xcrun simctl delete "$DEVICE" || true
}
trap cleanup EXIT
xcrun simctl boot "$DEVICE"
xcrun simctl bootstatus "$DEVICE" -b

run_one_checkout() {
  local DIR="$1"
  local TAG="$2"
  echo "== Install and run $TAG =="
  cd "$DIR/apps/example/ios/build/Build/Products/Release-iphonesimulator"
  APP="NitroUI Example.app"
  test -d "$APP"
  BUNDLE=$(/usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "$APP/Info.plist")
  xcrun simctl uninstall "$DEVICE" "$BUNDLE" >/dev/null 2>&1 || true
  xcrun simctl install "$DEVICE" "$APP"
  mkdir -p "$ROOT/results/$TAG"
  python3 "$DIR/scripts/performance/ios/harness/run.py" "$DEVICE" "$BUNDLE" "$ROOT/results/$TAG"
}

run_one_checkout "$BASE_DIR" base
run_one_checkout "$HEAD_DIR" head

python3 - <<'PY'
import json, pathlib, statistics
root = pathlib.Path('results')
for tag in ['base','head']:
    vals = {'text-update-label': {'elapsedMs': [], 'threadCpuMs': []}, 'text-update-core-text': {'elapsedMs': [], 'threadCpuMs': []}}
    for path in sorted((root/tag).glob('launch-*.json')):
        report = json.loads(path.read_text())
        for w in report['windows']:
            if w['name'] in vals:
                vals[w['name']]['elapsedMs'].append(w['elapsedMs'])
                vals[w['name']]['threadCpuMs'].append(w['threadCpuMs'])
    print(f'== {tag} ==')
    for name, metrics in vals.items():
        for metric, samples in metrics.items():
            print(tag, name, metric, 'n=', len(samples), 'samples=', [round(x,3) for x in samples], 'median=', round(statistics.median(samples),3))
PY