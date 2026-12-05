#!/usr/bin/env bash
set -euo pipefail

ROOT=$(pwd)
OUT_ROOT="$ROOT/perf-out"
rm -rf "$OUT_ROOT"
mkdir -p "$OUT_ROOT"

python3 scripts/performance/ios/harness/stage.py "$ROOT"

export XCODE_XCCONFIG_FILE="$OUT_ROOT/simulator.xcconfig"
cat > "$XCODE_XCCONFIG_FILE" <<'EOF'
CODE_SIGNING_ALLOWED = NO
CODE_SIGNING_REQUIRED = NO
CODE_SIGN_IDENTITY =
EOF

bun install --frozen-lockfile
bun run nitro-ui ios --release --build-only > "$OUT_ROOT/build.log" 2>&1

RUNTIME=$(xcrun simctl list runtimes -j | python3 - <<'PY'
import json,sys
runtimes=json.load(sys.stdin)["runtimes"]
for r in runtimes:
    ident=r.get("identifier","")
    avail=r.get("isAvailable", False)
    if avail and ident.startswith("com.apple.CoreSimulator.SimRuntime.iOS-"):
        print(ident)
        break
else:
    raise SystemExit("No available iOS simulator runtime found")
PY
)
DEVTYPE=$(xcrun simctl list devicetypes -j | python3 - <<'PY'
import json,sys
for d in json.load(sys.stdin)["devicetypes"]:
    name=d.get("name","")
    ident=d.get("identifier","")
    if name == "iPhone 17":
        print(ident)
        break
else:
    for d in json.load(sys.stdin).get("devicetypes",[]):
        pass
PY
)
if [[ -z "${DEVTYPE:-}" ]]; then
  DEVTYPE=$(xcrun simctl list devicetypes -j | python3 - <<'PY'
import json,sys
for d in json.load(sys.stdin)["devicetypes"]:
    ident=d.get("identifier","")
    if ident.startswith("com.apple.CoreSimulator.SimDeviceType.iPhone"):
        print(ident)
        break
else:
    raise SystemExit("No iPhone simulator device type found")
PY
)
fi

DEVICE=$(xcrun simctl create "Nitro UI Harness Verify" "$DEVTYPE" "$RUNTIME")
trap 'xcrun simctl delete "$DEVICE" >/dev/null 2>&1 || true' EXIT
xcrun simctl boot "$DEVICE" >/dev/null
xcrun simctl bootstatus "$DEVICE" -b

APP=$(find "$ROOT/apps/example/.nitro/ios/build/Build/Products" -path '*Release-iphonesimulator/*.app' | head -n 1)
if [[ -z "${APP:-}" ]]; then
  echo "Built app not found" >&2
  exit 1
fi
BUNDLE=$(/usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "$APP/Info.plist")
xcrun simctl install "$DEVICE" "$APP"

python3 scripts/performance/ios/harness/run.py "$DEVICE" "$BUNDLE" "$OUT_ROOT/raw" | tee "$OUT_ROOT/harness.log"

python3 - <<'PY'
import json, pathlib, platform, statistics, subprocess
root = pathlib.Path('perf-out/raw')
label=[]
core=[]
reports=[]
for path in sorted(root.glob('launch-*.json')):
    report=json.loads(path.read_text())
    reports.append(path.name)
    windows={w['name']: w for w in report['windows']}
    label.append(windows['text-update-label']['elapsedMs'])
    core.append(windows['text-update-core-text']['elapsedMs'])
print('reports', reports)
print('samples', {'label': len(label), 'core-text': len(core)})
print('label_ms', label)
print('core_text_ms', core)
print('label_median_ms', statistics.median(label))
print('core_text_median_ms', statistics.median(core))
print('speedup_x_median', statistics.median(label)/statistics.median(core))
print('simctl_env')
print(subprocess.check_output(['xcrun','simctl','list','devices','available']).decode())
print('host', platform.platform())
print('xcode', subprocess.check_output(['xcodebuild','-version']).decode())
PY