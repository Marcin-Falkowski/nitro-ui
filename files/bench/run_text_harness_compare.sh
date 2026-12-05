#!/usr/bin/env bash
set -euo pipefail

ROOT=$(pwd)
OUT="$ROOT/bench-out"
BASE_OUT="$OUT/base"
HEAD_OUT="$OUT/head"
APP_BUNDLE="com.margelo.nitroui.example"

rm -rf "$OUT"
mkdir -p "$BASE_OUT" "$HEAD_OUT"

echo "== Environment =="
sw_vers || true
xcodebuild -version || true
xcrun simctl list runtimes | sed -n '1,120p' || true
bun --version || true
python3 --version || true
node --version || true

pick_runtime() {
  xcrun simctl list runtimes -j | python3 - <<'PY'
import json,sys
runtimes=json.load(sys.stdin)["runtimes"]
for name in ["iOS 27.0", "iOS 18.0", "iOS 17.0"]:
    for r in runtimes:
        if r.get("isAvailable") and r.get("name")==name:
            print(r["identifier"])
            raise SystemExit(0)
for r in runtimes:
    if r.get("isAvailable") and r.get("platform")=="iOS":
        print(r["identifier"])
        raise SystemExit(0)
raise SystemExit(1)
PY
}

RUNTIME=$(pick_runtime)
DEVICE_TYPE="com.apple.CoreSimulator.SimDeviceType.iPhone-15"
if xcrun simctl list devicetypes | grep -q 'iPhone 17 ('; then
  DEVICE_TYPE="com.apple.CoreSimulator.SimDeviceType.iPhone-17"
fi

echo "Using runtime: $RUNTIME"
echo "Using device type: $DEVICE_TYPE"

run_side() {
  local side="$1"
  local target_dir="$2"
  echo "== Preparing $side =="
  git checkout --force "$side"
  git clean -fdx
  bun install --frozen-lockfile

  python3 scripts/performance/ios/harness/stage.py "$ROOT"

  export XCODE_XCCONFIG_FILE="$target_dir/simulator.xcconfig"
  cat > "$XCODE_XCCONFIG_FILE" <<'EOF'
CODE_SIGNING_ALLOWED = NO
CODE_SIGNING_REQUIRED = NO
CODE_SIGN_IDENTITY =
EOF

  echo "== Building $side release app =="
  bun run packages/nitro-ui-cli/src/cli.ts ios --root apps/example --release --build-only > "$target_dir/build.log" 2>&1 || {
    tail -100 "$target_dir/build.log"
    exit 1
  }

  local device
  device=$(xcrun simctl create "NitroUI Harness $side" "$DEVICE_TYPE" "$RUNTIME")
  echo "$device" > "$target_dir/device.txt"
  trap 'xcrun simctl delete "$device" >/dev/null 2>&1 || true' RETURN
  xcrun simctl boot "$device"
  xcrun simctl bootstatus "$device" -b

  local app_path
  app_path=$(find ~/Library/Developer/Xcode/DerivedData -path '*Build/Products/Release-iphonesimulator/*.app' -name 'nitro-ui-example.app' | head -n 1)
  if [[ -z "$app_path" ]]; then
    echo "App not found in DerivedData"
    exit 1
  fi
  echo "Installing $app_path"
  xcrun simctl install "$device" "$app_path"

  echo "== Running harness for $side =="
  python3 scripts/performance/ios/harness/run.py "$device" "$APP_BUNDLE" "$target_dir/raw" | tee "$target_dir/run.log"

  python3 - "$target_dir/raw" "$side" <<'PY'
import json, pathlib, statistics, sys
raw=pathlib.Path(sys.argv[1])
side=sys.argv[2]
reports=[json.loads(p.read_text()) for p in sorted(raw.glob('launch-*.json'))]
by={}
for r in reports:
    for w in r['windows']:
        by.setdefault(w['name'], {'elapsedMs':[], 'threadCpuMs':[]})
        by[w['name']]['elapsedMs'].append(w['elapsedMs'])
        by[w['name']]['threadCpuMs'].append(w['threadCpuMs'])
print(f'[{side}] sample_count={len(reports)}')
for name,vals in by.items():
    em=vals['elapsedMs']; cm=vals['threadCpuMs']
    print(f'[{side}] {name}: elapsed_ms min={min(em):.2f} median={statistics.median(em):.2f} max={max(em):.2f}; cpu_ms min={min(cm):.2f} median={statistics.median(cm):.2f} max={max(cm):.2f}')
PY
}

run_side base "$BASE_OUT"
run_side head "$HEAD_OUT"

echo "== Final comparison =="
python3 - "$BASE_OUT/raw" "$HEAD_OUT/raw" <<'PY'
import json, pathlib, statistics, sys

def load(raw):
    reports=[json.loads(p.read_text()) for p in sorted(pathlib.Path(raw).glob('launch-*.json'))]
    by={}
    for r in reports:
        for w in r['windows']:
            by.setdefault(w['name'], {'elapsedMs':[], 'threadCpuMs':[]})
            by[w['name']]['elapsedMs'].append(w['elapsedMs'])
            by[w['name']]['threadCpuMs'].append(w['threadCpuMs'])
    return by, len(reports)
base,n1=load(sys.argv[1])
head,n2=load(sys.argv[2])
print(f'base_samples={n1} head_samples={n2}')
if 'text-update-label' in base and 'text-update-label' in head:
    b=statistics.median(base['text-update-label']['elapsedMs'])
    h=statistics.median(head['text-update-label']['elapsedMs'])
    print(f'label baseline parity, elapsed median ms: base={b:.2f} head={h:.2f} ratio={h/b:.3f}')
if 'text-update-label' in head and 'text-update-core-text' in head:
    l=statistics.median(head['text-update-label']['elapsedMs'])
    c=statistics.median(head['text-update-core-text']['elapsedMs'])
    lc=statistics.median(head['text-update-label']['threadCpuMs'])
    cc=statistics.median(head['text-update-core-text']['threadCpuMs'])
    print(f'head claim check, elapsed median ms: label={l:.2f} core_text={c:.2f} speedup={l/c:.2f}x')
    print(f'head claim check, thread cpu median ms: label={lc:.2f} core_text={cc:.2f} speedup={lc/cc:.2f}x')
PY

echo "== Done =="
