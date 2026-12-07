#!/usr/bin/env bash
set -euo pipefail

ROOT="${1:-$PWD}"
BASE_DIR="$ROOT/base_checkout"
HEAD_DIR="$ROOT/head_checkout"
OUT_DIR="$ROOT/benchmark-out"
WORKLOAD_REL="apps/example/src/performance/workloads.tsx"

need() { command -v "$1" >/dev/null 2>&1 || { echo "missing dependency: $1" >&2; exit 1; }; }
need git
need python3
need bun
need jq
need adb
need unzip
need sha256sum

rm -rf "$OUT_DIR"
mkdir -p "$OUT_DIR"

prepare_arm() {
  local dir="$1"
  local arm="$2"
  pushd "$dir" >/dev/null
  git submodule update --init --recursive
  python3 scripts/performance/prepare.py "$dir" "$arm"
  bun install
  pushd apps/example >/dev/null
  bun run android --release --build-only --abi arm64-v8a
  popd >/dev/null
  local metadata="$dir/apps/example/.nitro/android/apks/release.json"
  local apk_rel
  apk_rel=$(jq -er '.elements[0].outputFile' "$metadata")
  cp "$dir/apps/example/$apk_rel" "$OUT_DIR/$arm.apk"
  popd >/dev/null
}

prepare_arm "$BASE_DIR" baseline
prepare_arm "$HEAD_DIR" candidate

DEVICE_JSON="$OUT_DIR/adc-device.json"
adc run --purpose ci --form-factor phone --api-level 35 --width 720 --height 1600 --dpi 320 -- bash -lc '
set -euo pipefail
printenv ANDROID_SERIAL ADC_LEASE_ID | sed "s/^/env:/"
python3 scripts/performance/run.py --fixed --pairs 8 --suite --output "$1/session" \
  --baseline "$2" "$3" --candidate "$4" "$5"
' _ "$OUT_DIR" "$BASE_DIR" "$OUT_DIR/baseline.apk" "$HEAD_DIR" "$OUT_DIR/candidate.apk"

python3 "$HEAD_DIR/scripts/performance/scenarios/report.py" --markdown "$OUT_DIR/session" > "$OUT_DIR/report.md"

echo '==== header-buttons raw samples ===='
python3 - <<'PY' "$OUT_DIR/session/raw.jsonl"
import json, sys, statistics
path = sys.argv[1]
base = []
head = []
with open(path) as f:
    for line in f:
        row = json.loads(line)
        arm = row.get('variant') or row.get('arm') or row.get('name')
        scenarios = row.get('scenarios') or {}
        hb = scenarios.get('header-buttons') if isinstance(scenarios, dict) else None
        if hb is None:
            continue
        sample = {
            'elapsedMs': hb['window']['elapsedMs'],
            'threadCpuMs': hb['window']['threadCpuMs'],
            'cycles': hb['window'].get('cycles'),
            'instructions': hb['window'].get('instructions'),
            'totalFrames': hb['frames']['totalFrames'],
            'jankyFrames': hb['frames']['jankyFrames'],
            'droppedReports': hb['frames']['droppedReports'],
            'deadlineOverrunMs': hb['frames']['deadlineOverrunMs'],
        }
        if arm == 'baseline':
            base.append(sample)
        elif arm == 'candidate':
            head.append(sample)

def summarize(name, rows):
    print(name, 'samples=', len(rows))
    if not rows:
        return
    for key in ['elapsedMs','threadCpuMs','totalFrames','jankyFrames','deadlineOverrunMs']:
        vals = [r[key] for r in rows]
        print(f'  {key}: median={statistics.median(vals):.3f} min={min(vals):.3f} max={max(vals):.3f}')
    if rows[0]['cycles'] is not None:
        for key in ['cycles','instructions']:
            vals = [r[key] for r in rows]
            print(f'  {key}: median={statistics.median(vals):.3f} min={min(vals):.3f} max={max(vals):.3f}')

summarize('baseline', base)
summarize('candidate', head)
PY

echo '==== environment ===='
uname -a
bun --version
java -version
adb version | head -n 1
python3 --version
if [[ -f "$OUT_DIR/session/session.json" ]]; then
  jq '{deviceId, properties, cpusOnline, pairs, buildType, suite, threadCounters, arms: {baseline: .arms.baseline.ref, candidate: .arms.candidate.ref}}' "$OUT_DIR/session/session.json"
fi
