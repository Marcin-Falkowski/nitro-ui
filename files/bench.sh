set -euo pipefail
ROOT="$PWD"
OUT="$ROOT/bench-out"
APP="$ROOT/apps/example"
rm -rf "$OUT"
mkdir -p "$OUT"

export XCODE_XCCONFIG_FILE="$OUT/simulator.xcconfig"
printf 'CODE_SIGNING_ALLOWED=NO\nCODE_SIGNING_REQUIRED=NO\nCODE_SIGN_IDENTITY=\n' > "$XCODE_XCCONFIG_FILE"

bun install --frozen-lockfile
python3 scripts/performance/ios/harness/stage.py "$ROOT"

BUILD_LOG="$OUT/build.log"
bun run packages/nitro-ui-cli/src/cli.ts ios --root "$APP" --release --build-only > "$BUILD_LOG" 2>&1 || { tail -100 "$BUILD_LOG"; exit 1; }

RUNTIME=$(xcrun simctl list runtimes -j | python3 - <<'PY'
import json,sys
runtimes=json.load(sys.stdin)["runtimes"]
for r in runtimes:
    if r.get("platform") == "iOS" and r.get("isAvailable"):
        print(r["identifier"])
        break
else:
    raise SystemExit("no available iOS runtime")
PY
)
DEVTYPE=$(xcrun simctl list devicetypes -j | python3 - <<'PY'
import json,sys
items=json.load(sys.stdin)["devicetypes"]
preferred=["iPhone 17","iPhone 16","iPhone 15","iPhone 14"]
name_to_id={item["name"]:item["identifier"] for item in items}
for name in preferred:
    if name in name_to_id:
        print(name_to_id[name])
        break
else:
    print(items[0]["identifier"])
PY
)
DEVICE=$(xcrun simctl create "NitroUI PR bench" "$DEVTYPE" "$RUNTIME")
trap 'xcrun simctl delete "$DEVICE" >/dev/null 2>&1 || true' EXIT
xcrun simctl boot "$DEVICE"
xcrun simctl bootstatus "$DEVICE" -b

APP_BUNDLE=$(find "$APP/.nitro/ios/build/Build/Products/Release-iphonesimulator" -maxdepth 1 -name '*.app' | head -n1)
if [ -z "$APP_BUNDLE" ]; then
  echo 'missing built .app' >&2
  exit 1
fi
BUNDLE_ID=$(/usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "$APP_BUNDLE/Info.plist")

xcrun simctl install "$DEVICE" "$APP_BUNDLE"
python3 scripts/performance/ios/harness/run.py "$DEVICE" "$BUNDLE_ID" "$OUT/runs"

python3 - <<'PY'
import json, pathlib, platform, subprocess, statistics
root = pathlib.Path('bench-out/runs')
launches=[]
for p in sorted(root.glob('launch-*.json')):
    report=json.loads(p.read_text())
    byname={w['name']:w for w in report['windows']}
    launches.append({
        'label_elapsed': byname['text-update-label']['elapsedMs'],
        'label_cpu': byname['text-update-label']['threadCpuMs'],
        'core_elapsed': byname['text-update-core-text']['elapsedMs'],
        'core_cpu': byname['text-update-core-text']['threadCpuMs'],
    })
print('samples', len(launches))
for i,s in enumerate(launches,1):
    print(f'launch {i}: label elapsed={s["label_elapsed"]:.3f} ms cpu={s["label_cpu"]:.3f} ms | core-text elapsed={s["core_elapsed"]:.3f} ms cpu={s["core_cpu"]:.3f} ms')
for key in ['label_elapsed','core_elapsed','label_cpu','core_cpu']:
    vals=[s[key] for s in launches]
    print(f'{key}: median={statistics.median(vals):.3f} ms min={min(vals):.3f} max={max(vals):.3f}')
ratio_elapsed = statistics.median([s['core_elapsed']/s['label_elapsed'] for s in launches])
ratio_cpu = statistics.median([s['core_cpu']/s['label_cpu'] for s in launches])
print(f'median core/label elapsed ratio={ratio_elapsed:.3f}')
print(f'median core/label cpu ratio={ratio_cpu:.3f}')
print('env:')
print(subprocess.check_output(['sw_vers']).decode().strip())
print(subprocess.check_output(['uname','-a']).decode().strip())
print(subprocess.check_output(['xcrun','simctl','list','devices']).decode().splitlines()[0])
print('bun', subprocess.check_output(['bun','--version']).decode().strip())
print('python', platform.python_version())
PY