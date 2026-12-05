#!/usr/bin/env bash
set -euo pipefail

ROOT=$(pwd)
TMP=${TMPDIR:-/tmp}/nitro-ui-text-bench-$$
BASE_DIR="$TMP/base"
HEAD_DIR="$TMP/head"
BASE_OUT="$TMP/out-base"
HEAD_OUT="$TMP/out-head"
DEVICE_NAME="Nitro UI Text Bench"
RUNTIME="com.apple.CoreSimulator.SimRuntime.iOS-27-0"
DEVTYPE="com.apple.CoreSimulator.SimDeviceType.iPhone-17"
BUNDLE="com.margelo.nitroui.example"

cleanup() {
  set +e
  if [[ -n "${DEVICE:-}" ]]; then
    xcrun simctl shutdown "$DEVICE" >/dev/null 2>&1 || true
    xcrun simctl delete "$DEVICE" >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT

mkdir -p "$TMP"

git worktree add "$BASE_DIR" base >/dev/null
git worktree add "$HEAD_DIR" head >/dev/null

prepare_checkout() {
  local DIR=$1
  pushd "$DIR" >/dev/null
  bun install --frozen-lockfile >/dev/null
  python3 scripts/performance/ios/harness/stage.py "$DIR"
  export XCODE_XCCONFIG_FILE="$TMP/simulator.xcconfig"
  cat > "$XCODE_XCCONFIG_FILE" <<'EOF'
CODE_SIGNING_ALLOWED = NO
CODE_SIGNING_REQUIRED = NO
CODE_SIGN_IDENTITY =
EOF
  bun run nitro-ui ios --release --build-only > "$TMP/$(basename "$DIR")-build.log" 2>&1
  popd >/dev/null
}

prepare_checkout "$BASE_DIR"
prepare_checkout "$HEAD_DIR"

DEVICE=$(xcrun simctl create "$DEVICE_NAME" "$DEVTYPE" "$RUNTIME")
xcrun simctl boot "$DEVICE"
xcrun simctl bootstatus "$DEVICE" -b

install_app() {
  local DIR=$1
  local APP
  APP=$(find "$DIR/apps/example" -path '*Release-iphonesimulator/NitroUI Example.app' -print -quit)
  if [[ -z "$APP" ]]; then
    echo "App not found under $DIR" >&2
    exit 1
  fi
  xcrun simctl uninstall "$DEVICE" "$BUNDLE" >/dev/null 2>&1 || true
  xcrun simctl install "$DEVICE" "$APP" >/dev/null
}

run_harness() {
  local DIR=$1
  local OUT=$2
  install_app "$DIR"
  python3 "$DIR/scripts/performance/ios/harness/run.py" "$DEVICE" "$BUNDLE" "$OUT"
}

run_harness "$BASE_DIR" "$BASE_OUT"
run_harness "$HEAD_DIR" "$HEAD_OUT"

python3 - "$BASE_OUT" "$HEAD_OUT" <<'PY'
import json, pathlib, sys, statistics, platform, subprocess
base_dir = pathlib.Path(sys.argv[1])
head_dir = pathlib.Path(sys.argv[2])

def collect(out_dir):
    samples = {"text-update-label": [], "text-update-core-text": []}
    cpu = {"text-update-label": [], "text-update-core-text": []}
    for p in sorted(out_dir.glob('launch-*.json')):
        report = json.loads(p.read_text())
        for w in report['windows']:
            if w['name'] in samples:
                samples[w['name']].append(w['elapsedMs'])
                cpu[w['name']].append(w['threadCpuMs'])
    return samples, cpu

base, base_cpu = collect(base_dir)
head, head_cpu = collect(head_dir)

def fmt(xs):
    return f"n={len(xs)} min={min(xs):.1f} median={statistics.median(xs):.1f} max={max(xs):.1f} ms"

def ratio(a, b):
    return (1 - statistics.median(b) / statistics.median(a)) * 100.0

print('Base text workload:')
for k in ['text-update-label', 'text-update-core-text']:
    print(f'  {k} elapsed {fmt(base[k])}; cpu {fmt(base_cpu[k])}')
print('Head text workload:')
for k in ['text-update-label', 'text-update-core-text']:
    print(f'  {k} elapsed {fmt(head[k])}; cpu {fmt(head_cpu[k])}')
print('Head core-text vs label speedup:')
print(f"  elapsed {ratio(head['text-update-label'], head['text-update-core-text']):.1f}%")
print(f"  cpu {ratio(head_cpu['text-update-label'], head_cpu['text-update-core-text']):.1f}%")
print('Environment:')
print('  macOS', platform.mac_ver()[0])
print('  machine', platform.machine())
print('  xcode', subprocess.check_output(['xcodebuild', '-version'], text=True).strip().replace('\n', '; '))
print('  bun', subprocess.check_output(['bun', '--version'], text=True).strip())
print('  python', platform.python_version())
print('  simulator', subprocess.check_output(['xcrun', 'simctl', 'list', 'devices', 'available'], text=True).splitlines()[0])
PY
