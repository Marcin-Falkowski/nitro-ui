#!/usr/bin/env bash
set -euo pipefail

ROOT=$(pwd)
BASE_DIR="$ROOT/_perf_base"
HEAD_DIR="$ROOT/_perf_head"
OUT="$ROOT/_perf_results"
DEVICE_NAME="Nitro UI PR1214 Harness"
RUNTIME="com.apple.CoreSimulator.SimRuntime.iOS-27-0"
DEVTYPE="com.apple.CoreSimulator.SimDeviceType.iPhone-17"

echo "== Environment =="
uname -a
sw_vers
xcodebuild -version
python3 --version
bun --version
node --version || true
java -version || true

echo "== Prepare clean worktrees =="
rm -rf "$BASE_DIR" "$HEAD_DIR" "$OUT"
mkdir -p "$OUT"

git worktree add "$BASE_DIR" --detach HEAD^ >/dev/null
git worktree add "$HEAD_DIR" --detach HEAD >/dev/null
cleanup() {
  set +e
  if [[ -n "${DEVICE:-}" ]]; then
    xcrun simctl shutdown "$DEVICE" >/dev/null 2>&1 || true
    xcrun simctl delete "$DEVICE" >/dev/null 2>&1 || true
  fi
  git worktree remove -f "$BASE_DIR" >/dev/null 2>&1 || true
  git worktree remove -f "$HEAD_DIR" >/dev/null 2>&1 || true
}
trap cleanup EXIT

setup_checkout() {
  local DIR=$1
  echo "== Install deps in $DIR =="
  (cd "$DIR" && bun install --frozen-lockfile)
}

build_and_stage() {
  local DIR=$1
  local TAG=$2
  echo "== Stage harness in $TAG =="
  (cd "$DIR" && python3 scripts/performance/ios/harness/stage.py "$DIR")
  echo "== Build iOS Release example app in $TAG =="
  (cd "$DIR/apps/example" && bun run nitro-ui ios --release --build-only > "$OUT/build-$TAG.log" 2>&1)
}

setup_checkout "$BASE_DIR"
setup_checkout "$HEAD_DIR"

build_and_stage "$BASE_DIR" base
build_and_stage "$HEAD_DIR" head

echo "== Create simulator =="
DEVICE=$(xcrun simctl create "$DEVICE_NAME" "$DEVTYPE" "$RUNTIME")
xcrun simctl boot "$DEVICE"
open -a Simulator >/dev/null 2>&1 || true
xcrun simctl bootstatus "$DEVICE" -b

run_head() {
  local DIR=$1
  local RUN=$2
  local DEST="$OUT/head-run-$RUN"
  echo "== Run head harness launch set $RUN =="
  (cd "$DIR" && python3 scripts/performance/ios/harness/run.py "$DEVICE" "com.margelo.nitroui.example" "$DEST")
}

for i in 1 2 3; do
  run_head "$HEAD_DIR" "$i"
done

echo "== Summarize head text workloads =="
python3 - <<'PY'
import json, pathlib, statistics, platform, subprocess
root = pathlib.Path('_perf_results')
label_elapsed=[]; label_cpu=[]; core_elapsed=[]; core_cpu=[]
for p in sorted(root.glob('head-run-*/launch-*.json')):
    data=json.loads(p.read_text())
    by={w['name']:w for w in data['windows']}
    label_elapsed.append(by['text-update-label']['elapsedMs'])
    label_cpu.append(by['text-update-label']['threadCpuMs'])
    core_elapsed.append(by['text-update-core-text']['elapsedMs'])
    core_cpu.append(by['text-update-core-text']['threadCpuMs'])
print('samples', len(label_elapsed))
print('label elapsed ms', label_elapsed)
print('core-text elapsed ms', core_elapsed)
print('label cpu ms', label_cpu)
print('core-text cpu ms', core_cpu)
print('median label elapsed ms', statistics.median(label_elapsed))
print('median core-text elapsed ms', statistics.median(core_elapsed))
print('median label cpu ms', statistics.median(label_cpu))
print('median core-text cpu ms', statistics.median(core_cpu))
print('speedup elapsed x', round(statistics.median(label_elapsed)/statistics.median(core_elapsed), 3))
print('speedup cpu x', round(statistics.median(label_cpu)/statistics.median(core_cpu), 3))
print('host', platform.platform())
print('xcode', subprocess.check_output(['xcodebuild','-version'], text=True).strip().replace('\n',' | '))
print('simulators')
print(subprocess.check_output(['xcrun','simctl','list','devices','available'], text=True))
PY
