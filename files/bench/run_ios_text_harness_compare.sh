#!/usr/bin/env bash
set -euo pipefail

ROOT=$(pwd)
BASE_DIR="$ROOT/base_checkout"
HEAD_DIR="$ROOT/head_checkout"
WORKDIR="$ROOT/bench_artifacts"
SIM_NAME="Nitro UI Harness Bench"
RUNTIME="com.apple.CoreSimulator.SimRuntime.iOS-27-0"
DEVICE_TYPE="com.apple.CoreSimulator.SimDeviceType.iPhone-17"
BUNDLE="com.margelo.nitroui.example"

rm -rf "$WORKDIR"
mkdir -p "$WORKDIR"

prepare_checkout() {
  local dir="$1"
  pushd "$dir" >/dev/null
  bun install --frozen-lockfile
  python3 scripts/performance/ios/harness/stage.py .
  export XCODE_XCCONFIG_FILE="$WORKDIR/simulator.xcconfig"
  cat > "$XCODE_XCCONFIG_FILE" <<'EOF'
CODE_SIGNING_ALLOWED = NO
CODE_SIGNING_REQUIRED = NO
CODE_SIGN_IDENTITY =
EOF
  bun run nitro-ui ios --release --build-only > "$WORKDIR/$(basename "$dir")-build.log" 2>&1
  popd >/dev/null
}

install_app() {
  local dir="$1"
  xcrun simctl uninstall booted "$BUNDLE" >/dev/null 2>&1 || true
  xcrun simctl install booted "$dir/apps/example/.nitro/ios/build/Build/Products/Release-iphonesimulator/NitroUI Example.app"
}

collect_runs() {
  local label="$1"
  local dir="$2"
  local outdir="$WORKDIR/$label"
  mkdir -p "$outdir"
  install_app "$dir"
  python3 "$dir/scripts/performance/ios/harness/run.py" booted "$BUNDLE" "$outdir" | tee "$WORKDIR/${label}-driver.log"
}

python3 - <<'PY'
import json, os, statistics
root = os.path.join(os.getcwd(), 'bench_artifacts')
for arm in ['base','head']:
    outdir = os.path.join(root, arm)
    rows = []
    for launch in (1,2,3):
        with open(os.path.join(outdir, f'launch-{launch}.json')) as f:
            report = json.load(f)
        for w in report['windows']:
            if w['name'] in ('text-update-label','text-update-core-text'):
                rows.append((w['name'], w['elapsedMs'], w['threadCpuMs']))
    by = {}
    for name, elapsed, cpu in rows:
        by.setdefault(name, {'elapsed': [], 'cpu': []})
        by[name]['elapsed'].append(elapsed)
        by[name]['cpu'].append(cpu)
    print(f'ARM={arm}')
    for name in ('text-update-label','text-update-core-text'):
        e = by[name]['elapsed']; c = by[name]['cpu']
        print(f'{name}: samples={len(e)} elapsed_ms={e} median_elapsed_ms={statistics.median(e):.3f} cpu_ms={c} median_cpu_ms={statistics.median(c):.3f}')
    speedup = statistics.median(by['text-update-label']['elapsed']) / statistics.median(by['text-update-core-text']['elapsed'])
    print(f'median_elapsed_speedup_label_over_core_text={speedup:.3f}x')
PY

printf '\nEnvironment:\n'
uname -a
sw_vers
xcodebuild -version
bun --version
python3 --version
xcrun simctl list devices | sed -n '/iPhone 17/,+3p'
