#!/usr/bin/env bash
set -euo pipefail

ROOT=${1:-$PWD}
cd "$ROOT"

export CI=1
export NSUnbufferedIO=YES

printf '== Environment ==\n'
uname -a
sw_vers || true
xcodebuild -version
bun --version
python3 --version
node --version || true
java -version || true

printf '\n== Install dependencies ==\n'
bun install --frozen-lockfile

printf '\n== Stage iOS harness workloads into example app ==\n'
python3 scripts/performance/ios/harness/stage.py "$ROOT"

printf '\n== Build example iOS app in Release ==\n'
bun run nitro-ui ios --release --build-only

APP_BUNDLE="com.margelo.nitroui.example"
DEVICE_NAME="Nitro UI Harness"
RUNTIME=$(xcrun simctl list runtimes -j | python3 - <<'PY'
import json,sys
runtimes=json.load(sys.stdin)["runtimes"]
preferred=None
fallback=None
for r in runtimes:
    if not r.get("isAvailable", False):
        continue
    ident=r["identifier"]
    name=r.get("name","")
    if "iOS" not in name and "iOS" not in ident:
        continue
    fallback=ident if fallback is None else fallback
    if "27" in ident or "27" in name:
        preferred=ident
        break
print(preferred or fallback or "")
PY
)
if [[ -z "$RUNTIME" ]]; then
  echo 'No available iOS simulator runtime found' >&2
  exit 1
fi
DEVTYPE=$(xcrun simctl list devicetypes -j | python3 - <<'PY'
import json,sys
items=json.load(sys.stdin)["devicetypes"]
preferred=None
fallback=None
for d in items:
    name=d.get("name","")
    ident=d["identifier"]
    if fallback is None and ("iPhone" in name):
        fallback=ident
    if name == "iPhone 17":
        preferred=ident
        break
print(preferred or fallback or "")
PY
)
if [[ -z "$DEVTYPE" ]]; then
  echo 'No available iPhone simulator device type found' >&2
  exit 1
fi

DEVICE=$(xcrun simctl create "$DEVICE_NAME" "$DEVTYPE" "$RUNTIME")
cleanup() {
  xcrun simctl shutdown "$DEVICE" >/dev/null 2>&1 || true
  xcrun simctl delete "$DEVICE" >/dev/null 2>&1 || true
}
trap cleanup EXIT

xcrun simctl boot "$DEVICE"
xcrun simctl bootstatus "$DEVICE" -b

APP=$(find "$ROOT/apps/example/ios/build" -path '*/Release-iphonesimulator/*.app' -name '*.app' | head -n 1)
if [[ -z "$APP" ]]; then
  echo 'Built .app not found under apps/example/ios/build' >&2
  exit 1
fi

printf '\n== Install app ==\n'
xcrun simctl install "$DEVICE" "$APP"

OUTDIR=$(mktemp -d)
printf '\n== Run harness three times ==\n'
python3 scripts/performance/ios/harness/run.py "$DEVICE" "$APP_BUNDLE" "$OUTDIR"

printf '\n== Summarize text workloads ==\n'
python3 - "$OUTDIR" <<'PY'
import json, pathlib, statistics, sys
out = pathlib.Path(sys.argv[1])
label_elapsed=[]
label_cpu=[]
core_elapsed=[]
core_cpu=[]
for path in sorted(out.glob('launch-*.json')):
    report=json.loads(path.read_text())
    by_name={w['name']:w for w in report['windows']}
    label=by_name['text-update-label']
    core=by_name['text-update-core-text']
    label_elapsed.append(label['elapsedMs'])
    label_cpu.append(label['threadCpuMs'])
    core_elapsed.append(core['elapsedMs'])
    core_cpu.append(core['threadCpuMs'])

def fmt(xs):
    return f"n={len(xs)} min={min(xs):.1f} median={statistics.median(xs):.1f} max={max(xs):.1f}"
print('text-update-label elapsedMs  ', fmt(label_elapsed))
print('text-update-core-text elapsedMs', fmt(core_elapsed))
print('text-update-label threadCpuMs  ', fmt(label_cpu))
print('text-update-core-text threadCpuMs', fmt(core_cpu))
print('speedup elapsed median x', f"{statistics.median(label_elapsed)/statistics.median(core_elapsed):.2f}")
print('speedup cpu median x    ', f"{statistics.median(label_cpu)/statistics.median(core_cpu):.2f}")
PY

printf '\n== Raw launch windows ==\n'
for f in "$OUTDIR"/launch-*.json; do
  echo "--- $(basename "$f") ---"
  python3 - "$f" <<'PY'
import json,sys
report=json.load(open(sys.argv[1]))
for w in report['windows']:
    print(f"{w['name']}: elapsedMs={w['elapsedMs']:.1f} threadCpuMs={w['threadCpuMs']:.1f} threadId={w['threadId']} countersAvailable={w['countersAvailable']}")
PY
done

printf '\n== Final environment ==\n'
echo "app=$APP"
echo "bundle=$APP_BUNDLE"
echo "device=$DEVICE"
echo "runtime=$RUNTIME"
echo "devtype=$DEVTYPE"
xcrun simctl getenv "$DEVICE" SIMULATOR_MODEL_IDENTIFIER || true
