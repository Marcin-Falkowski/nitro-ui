#!/bin/bash
set -euo pipefail

ROOT=$(pwd)
OUT="$ROOT/perf-out"
mkdir -p "$OUT"

echo "== Environment =="
uname -a
sw_vers || true
xcodebuild -version
python3 --version
bun --version
node --version || true

export XCODE_XCCONFIG_FILE="$OUT/simulator.xcconfig"
cat > "$XCODE_XCCONFIG_FILE" <<'EOF'
CODE_SIGNING_ALLOWED = NO
CODE_SIGNING_REQUIRED = NO
CODE_SIGN_IDENTITY =
EOF

rm -rf "$OUT/base" "$OUT/head"
mkdir -p "$OUT/base" "$OUT/head"

run_side() {
  local side="$1"
  local outdir="$2"

  echo "== Preparing $side =="
  git checkout --force "$side"

  bun install --frozen-lockfile
  python3 scripts/performance/ios/harness/stage.py --checkout "$ROOT"
  bun run nitro-ui ios --release --build-only > "$outdir/build.log" 2>&1 || { tail -100 "$outdir/build.log"; exit 1; }

  local device
  local runtime
  runtime=$(xcrun simctl list runtimes | awk -F'[()]' '/iOS 27\./ && /available/ {print $2; exit}')
  if [ -z "$runtime" ]; then
    runtime=$(xcrun simctl list runtimes | awk -F'[()]' '/iOS 26\./ && /available/ {print $2; exit}')
  fi
  if [ -z "$runtime" ]; then
    echo "No suitable iOS simulator runtime found"
    exit 1
  fi
  local devtype="com.apple.CoreSimulator.SimDeviceType.iPhone-17"
  if ! xcrun simctl list devicetypes | grep -q "$devtype"; then
    devtype="com.apple.CoreSimulator.SimDeviceType.iPhone-16"
  fi

  device=$(xcrun simctl create "NitroUI Harness $side" "$devtype" "$runtime")
  trap 'xcrun simctl delete "$device" >/dev/null 2>&1 || true' RETURN
  xcrun simctl boot "$device"
  xcrun simctl bootstatus "$device" -b

  local app
  app=$(find "$ROOT/apps/example/.nitro/ios/build/Build/Products/Release-iphonesimulator" -maxdepth 1 -name '*.app' | head -n1)
  if [ -z "$app" ]; then
    echo "Built app not found"
    exit 1
  fi
  xcrun simctl install "$device" "$app"

  python3 scripts/performance/ios/harness/run.py "$device" com.margelo.nitroui.example "$outdir/runs" | tee "$outdir/harness.txt"

  python3 - <<'PY' "$outdir"
import json, pathlib, statistics, sys
outdir = pathlib.Path(sys.argv[1])
launches = []
for path in sorted((outdir / 'runs').glob('launch-*.json')):
    report = json.loads(path.read_text())
    launches.append(report)

def samples(name, field):
    vals = []
    for report in launches:
        for w in report['windows']:
            if w['name'] == name:
                vals.append(w[field])
    return vals
for metric in ['elapsedMs', 'threadCpuMs']:
    label = samples('text-update-label', metric)
    core = samples('text-update-core-text', metric)
    print(f'{metric} label n={len(label)} samples={label} median={statistics.median(label):.3f} ms')
    print(f'{metric} core-text n={len(core)} samples={core} median={statistics.median(core):.3f} ms')
PY

  xcrun simctl shutdown "$device" || true
  xcrun simctl delete "$device" || true
  trap - RETURN
}

run_side base "$OUT/base"
run_side head "$OUT/head"

echo "== Done =="