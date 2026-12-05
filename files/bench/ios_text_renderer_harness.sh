set -euo pipefail
ROOT="$(pwd)"
APP="$ROOT/apps/example"
OUT="$ROOT/bench-out"
mkdir -p "$OUT"

python3 "$ROOT/scripts/performance/ios/harness/stage.py" "$ROOT"

cd "$APP"
bun install --frozen-lockfile
export XCODE_XCCONFIG_FILE="$OUT/simulator.xcconfig"
cat > "$XCODE_XCCONFIG_FILE" <<'EOF'
CODE_SIGNING_ALLOWED = NO
CODE_SIGNING_REQUIRED = NO
CODE_SIGN_IDENTITY =
EOF
bun run nitro-ui ios --release --build-only > "$OUT/build.log" 2>&1

DEVICE=$(xcrun simctl create "NitroUI Harness" com.apple.CoreSimulator.SimDeviceType.iPhone-17 com.apple.CoreSimulator.SimRuntime.iOS-27-0)
cleanup() {
  xcrun simctl delete "$DEVICE" >/dev/null 2>&1 || true
}
trap cleanup EXIT
xcrun simctl boot "$DEVICE"
xcrun simctl bootstatus "$DEVICE" -b
BUNDLE="com.margelo.nitroui.example"
python3 "$ROOT/scripts/performance/ios/harness/run.py" "$DEVICE" "$BUNDLE" "$OUT/runs"
python3 - <<'PY'
import json, pathlib, statistics, platform, subprocess
out = pathlib.Path('bench-out/runs')
label_elapsed=[]; core_elapsed=[]; label_cpu=[]; core_cpu=[]
for p in sorted(out.glob('launch-*.json')):
    report=json.loads(p.read_text())
    by={w['name']:w for w in report['windows']}
    label_elapsed.append(by['text-update-label']['elapsedMs'])
    core_elapsed.append(by['text-update-core-text']['elapsedMs'])
    label_cpu.append(by['text-update-label']['threadCpuMs'])
    core_cpu.append(by['text-update-core-text']['threadCpuMs'])
print('samples', len(label_elapsed))
print('text-update-label elapsedMs', label_elapsed)
print('text-update-core-text elapsedMs', core_elapsed)
print('text-update-label threadCpuMs', label_cpu)
print('text-update-core-text threadCpuMs', core_cpu)
print('median elapsedMs label/core', statistics.median(label_elapsed), statistics.median(core_elapsed))
print('median threadCpuMs label/core', statistics.median(label_cpu), statistics.median(core_cpu))
print('env python', platform.python_version())
print('env macOS', platform.platform())
print('env xcode', subprocess.check_output(['xcodebuild','-version'], text=True).strip().replace('\n',' | '))
print('env bun', subprocess.check_output(['bun','--version'], text=True).strip())
print('env sim runtimes')
print(subprocess.check_output(['xcrun','simctl','list','runtimes'], text=True))
PY