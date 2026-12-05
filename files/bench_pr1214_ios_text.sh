#!/usr/bin/env bash
set -euo pipefail

ROOT=$(pwd)
OUT="$ROOT/bench-out"
APP_ROOT="$ROOT/apps/example"
BUNDLE="com.margelo.nitroui.example"
DEVICE_NAME="Nitro UI Harness"
DEVICE_TYPE="com.apple.CoreSimulator.SimDeviceType.iPhone-17"
RUNTIME=$(xcrun simctl list runtimes -j | python3 - <<'PY'
import json,sys
runtimes=json.load(sys.stdin)["runtimes"]
choices=[r for r in runtimes if r.get("isAvailable") and r.get("identifier",""").startswith("com.apple.CoreSimulator.SimRuntime.iOS-")]
choices.sort(key=lambda r: r["identifier"], reverse=True)
if not choices:
    raise SystemExit("no iOS simulator runtime available")
print(choices[0]["identifier"])
PY
)

rm -rf "$OUT"
mkdir -p "$OUT"

printf 'Using runtime: %s\n' "$RUNTIME"
python3 scripts/performance/ios/harness/stage.py "$ROOT"

export XCODE_XCCONFIG_FILE="$OUT/simulator.xcconfig"
cat > "$XCODE_XCCONFIG_FILE" <<'EOF'
CODE_SIGNING_ALLOWED = NO
CODE_SIGNING_REQUIRED = NO
CODE_SIGN_IDENTITY =
EOF

BUILD_LOG="$OUT/build.log"
bun install > "$OUT/bun-install.log" 2>&1
bun run nitro-ui ios --release --build-only > "$BUILD_LOG" 2>&1 || { tail -100 "$BUILD_LOG"; exit 1; }

APP_PATH=$(find "$APP_ROOT/.nitro/ios/build" -path '*Release-iphonesimulator/*.app' | head -n 1)
if [[ -z "${APP_PATH:-}" ]]; then
  echo 'Failed to locate built .app bundle' >&2
  exit 1
fi

device=$(xcrun simctl create "$DEVICE_NAME" "$DEVICE_TYPE" "$RUNTIME")
cleanup() {
  xcrun simctl delete "$device" >/dev/null 2>&1 || true
}
trap cleanup EXIT
xcrun simctl boot "$device" >/dev/null
xcrun simctl bootstatus "$device" -b
xcrun simctl install "$device" "$APP_PATH"

python3 scripts/performance/ios/harness/run.py "$device" "$BUNDLE" "$OUT/raw"

python3 - <<'PY'
import json, pathlib, statistics, platform, subprocess
out = pathlib.Path('bench-out/raw')
label_elapsed=[]
core_elapsed=[]
label_cpu=[]
core_cpu=[]
reports=[]
for p in sorted(out.glob('launch-*.json')):
    report=json.loads(p.read_text())
    reports.append(p.name)
    by_name={w['name']:w for w in report['windows']}
    label_elapsed.append(by_name['text-update-label']['elapsedMs'])
    core_elapsed.append(by_name['text-update-core-text']['elapsedMs'])
    label_cpu.append(by_name['text-update-label']['threadCpuMs'])
    core_cpu.append(by_name['text-update-core-text']['threadCpuMs'])

def fmt(xs):
    return f"n={len(xs)} samples={xs} median={statistics.median(xs):.1f} ms min={min(xs):.1f} ms max={max(xs):.1f} ms"
print('text-update-label elapsed:', fmt(label_elapsed))
print('text-update-core-text elapsed:', fmt(core_elapsed))
print('text-update-label threadCpu:', fmt(label_cpu))
print('text-update-core-text threadCpu:', fmt(core_cpu))
print('reports:', reports)
print('environment:')
print('  macOS:', platform.platform())
print('  Xcode:', subprocess.check_output(['xcodebuild','-version'], text=True).strip().replace('\n', '; '))
print('  Bun:', subprocess.check_output(['bun','--version'], text=True).strip())
print('  Runtime:', subprocess.check_output("xcrun simctl list runtimes | grep 'iOS' | head -n 1", shell=True, text=True).strip())
print('  Device type: iPhone 17 simulator')
PY