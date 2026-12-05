#!/usr/bin/env bash
set -euo pipefail

ROOT=$(pwd)
BASE_DIR="$ROOT/_perf_base"
HEAD_DIR="$ROOT/_perf_head"
ARTIFACTS="$ROOT/_perf_artifacts"

echo "Preparing worktrees..."
rm -rf "$BASE_DIR" "$HEAD_DIR" "$ARTIFACTS"
git worktree add "$BASE_DIR" --detach HEAD^ >/dev/null
cp -R "$ROOT" "$HEAD_DIR"
mkdir -p "$ARTIFACTS"

build_and_run() {
  local SIDE=$1
  local DIR=$2
  local OUT="$ARTIFACTS/$SIDE"
  mkdir -p "$OUT"

  echo "=== [$SIDE] install deps ==="
  cd "$DIR"
  bun install --frozen-lockfile

  echo "=== [$SIDE] stage iOS harness workloads ==="
  python3 scripts/performance/ios/harness/stage.py "$DIR"

  echo "=== [$SIDE] build Release example app ==="
  export XCODE_XCCONFIG_FILE="$OUT/simulator.xcconfig"
  cat > "$XCODE_XCCONFIG_FILE" <<'EOF'
CODE_SIGNING_ALLOWED = NO
CODE_SIGNING_REQUIRED = NO
CODE_SIGN_IDENTITY =
EOF
  bun run nitro-ui ios --release --build-only > "$OUT/build.log" 2>&1 || { tail -100 "$OUT/build.log"; exit 1; }

  echo "=== [$SIDE] create simulator ==="
  local DEVICE
  DEVICE=$(xcrun simctl create "NitroUI Harness $SIDE $$" com.apple.CoreSimulator.SimDeviceType.iPhone-17 com.apple.CoreSimulator.SimRuntime.iOS-27-0)
  trap 'xcrun simctl delete "$DEVICE" >/dev/null 2>&1 || true' RETURN
  xcrun simctl boot "$DEVICE" >/dev/null
  xcrun simctl bootstatus "$DEVICE" -b

  echo "=== [$SIDE] locate and install app ==="
  local APP
  APP=$(find "$DIR" -path '*Build/Products/Release-iphonesimulator/*.app' | head -n 1)
  test -n "$APP"
  /usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "$APP/Info.plist" > "$OUT/bundle.txt"
  local BUNDLE
  BUNDLE=$(cat "$OUT/bundle.txt")
  xcrun simctl install "$DEVICE" "$APP"

  echo "=== [$SIDE] run harness 3 launches ==="
  python3 scripts/performance/ios/harness/run.py "$DEVICE" "$BUNDLE" "$OUT/runs" | tee "$OUT/run-summary.txt"

  python3 - <<'PY' "$OUT"
import json, pathlib, statistics, sys
out = pathlib.Path(sys.argv[1])
label_elapsed=[]
core_elapsed=[]
label_cpu=[]
core_cpu=[]
for p in sorted((out/'runs').glob('launch-*.json')):
    report=json.loads(p.read_text())
    by={w['name']:w for w in report['windows']}
    label_elapsed.append(by['text-update-label']['elapsedMs'])
    core_elapsed.append(by['text-update-core-text']['elapsedMs'])
    label_cpu.append(by['text-update-label']['threadCpuMs'])
    core_cpu.append(by['text-update-core-text']['threadCpuMs'])
print('SIDE', out.name)
print('samples', len(label_elapsed))
print('label elapsed ms', label_elapsed, 'median', statistics.median(label_elapsed))
print('core-text elapsed ms', core_elapsed, 'median', statistics.median(core_elapsed))
print('label cpu ms', label_cpu, 'median', statistics.median(label_cpu))
print('core-text cpu ms', core_cpu, 'median', statistics.median(core_cpu))
PY
}

build_and_run base "$BASE_DIR"
build_and_run head "$HEAD_DIR"

python3 - <<'PY'
import json, pathlib, statistics
root = pathlib.Path('_perf_artifacts')
for side in ['base','head']:
    vals = {'label_elapsed':[], 'core_elapsed':[], 'label_cpu':[], 'core_cpu':[]}
    for p in sorted((root/side/'runs').glob('launch-*.json')):
        report=json.loads(p.read_text())
        by={w['name']:w for w in report['windows']}
        vals['label_elapsed'].append(by['text-update-label']['elapsedMs'])
        vals['core_elapsed'].append(by['text-update-core-text']['elapsedMs'])
        vals['label_cpu'].append(by['text-update-label']['threadCpuMs'])
        vals['core_cpu'].append(by['text-update-core-text']['threadCpuMs'])
    print(f'FINAL {side}: samples={len(vals["label_elapsed"])} elapsed_label_median_ms={statistics.median(vals["label_elapsed"]):.2f} elapsed_core_median_ms={statistics.median(vals["core_elapsed"]):.2f} cpu_label_median_ms={statistics.median(vals["label_cpu"]):.2f} cpu_core_median_ms={statistics.median(vals["core_cpu"]):.2f}')
PY

echo "Environment:"
sw_vers
xcodebuild -version
bun --version
python3 --version
uname -a
xcrun simctl list runtimes | grep 'iOS 27.0' || true
