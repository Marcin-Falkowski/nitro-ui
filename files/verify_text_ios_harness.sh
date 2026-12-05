#!/usr/bin/env bash
set -euo pipefail

ROOT=$(pwd)
OUT="$ROOT/perf-out"
APP_DIR="$ROOT/apps/example"
BUNDLE="com.margelo.nitroui.example"
DEVICE_NAME="Nitro UI Harness"
DEVICE_TYPE="com.apple.CoreSimulator.SimDeviceType.iPhone-17"
RUNTIME=$(xcrun simctl list runtimes | awk -F '[()]' '/iOS 27\./ && /available/ {print $2; exit}')
if [[ -z "${RUNTIME:-}" ]]; then
  RUNTIME=$(xcrun simctl list runtimes | awk -F '[()]' '/iOS 26\./ && /available/ {print $2; exit}')
fi
if [[ -z "${RUNTIME:-}" ]]; then
  echo "No suitable iOS simulator runtime found" >&2
  exit 1
fi

rm -rf "$OUT"
mkdir -p "$OUT"

export XCODE_XCCONFIG_FILE="$OUT/simulator.xcconfig"
cat > "$XCODE_XCCONFIG_FILE" <<'EOF'
CODE_SIGNING_ALLOWED = NO
CODE_SIGNING_REQUIRED = NO
CODE_SIGN_IDENTITY =
EOF

python3 scripts/performance/ios/harness/stage.py "$ROOT"
bun install --frozen-lockfile
bun run packages/nitro-ui-cli/src/cli.ts ios --root apps/example --release --build-only > "$OUT/build.log" 2>&1

DEVICE=$(xcrun simctl create "$DEVICE_NAME" "$DEVICE_TYPE" "$RUNTIME")
cleanup() {
  xcrun simctl delete "$DEVICE" >/dev/null 2>&1 || true
}
trap cleanup EXIT
xcrun simctl boot "$DEVICE"
xcrun simctl bootstatus "$DEVICE" -b
APP=$(find "$APP_DIR/ios/build/Build/Products/Release-iphonesimulator" -maxdepth 1 -name '*.app' | head -n 1)
if [[ -z "${APP:-}" ]]; then
  echo "Built app not found" >&2
  exit 1
fi
xcrun simctl install "$DEVICE" "$APP" > /dev/null
python3 scripts/performance/ios/harness/run.py "$DEVICE" "$BUNDLE" "$OUT/run"

python3 - <<'PY'
import json, os, platform, statistics, subprocess
from pathlib import Path
out = Path('perf-out/run')
label_elapsed=[]
label_cpu=[]
core_elapsed=[]
core_cpu=[]
for path in sorted(out.glob('launch-*.json')):
    report=json.loads(path.read_text())
    wins={w['name']:w for w in report['windows']}
    le=wins['text-update-label']['elapsedMs']
    lc=wins['text-update-label']['threadCpuMs']
    ce=wins['text-update-core-text']['elapsedMs']
    cc=wins['text-update-core-text']['threadCpuMs']
    label_elapsed.append(le); label_cpu.append(lc)
    core_elapsed.append(ce); core_cpu.append(cc)
    print(f"{path.name}: label elapsed={le:.2f} ms cpu={lc:.2f} ms | core-text elapsed={ce:.2f} ms cpu={cc:.2f} ms")
print(f"samples={len(label_elapsed)}")
print(f"label elapsed ms: min={min(label_elapsed):.2f} median={statistics.median(label_elapsed):.2f} max={max(label_elapsed):.2f}")
print(f"core-text elapsed ms: min={min(core_elapsed):.2f} median={statistics.median(core_elapsed):.2f} max={max(core_elapsed):.2f}")
print(f"label threadCpu ms: min={min(label_cpu):.2f} median={statistics.median(label_cpu):.2f} max={max(label_cpu):.2f}")
print(f"core-text threadCpu ms: min={min(core_cpu):.2f} median={statistics.median(core_cpu):.2f} max={max(core_cpu):.2f}")
ratio = statistics.median(core_elapsed) / statistics.median(label_elapsed)
print(f"median elapsed ratio core/label={ratio:.3f}")
print("environment:")
print(subprocess.check_output(['sw_vers']).decode().strip())
print(subprocess.check_output(['xcodebuild','-version']).decode().strip())
print(subprocess.check_output(['xcrun','simctl','list','devices']).decode().splitlines()[0])
print(f"python={platform.python_version()}")
PY
