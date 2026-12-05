#!/usr/bin/env bash
set -euo pipefail

ROOT=$(pwd)
OUT="$ROOT/perf-out"
BASE_APP="$OUT/base-app"
HEAD_APP="$OUT/head-app"
BASE_RESULTS="$OUT/base-results"
HEAD_RESULTS="$OUT/head-results"
DEVICE_NAME="Nitro UI Perf"
RUNTIME="com.apple.CoreSimulator.SimRuntime.iOS-27-0"
DEVTYPE="com.apple.CoreSimulator.SimDeviceType.iPhone-17"
BUNDLE="com.margelo.nitroui.example"

rm -rf "$OUT"
mkdir -p "$OUT"

prepare_checkout() {
  local side="$1"
  local dest="$2"
  mkdir -p "$dest"
  rsync -a --delete --exclude '.git' "$ROOT/" "$dest/"
}

stage_and_build() {
  local appdir="$1"
  local side="$2"
  echo "== [$side] install =="
  (cd "$appdir" && bun install --frozen-lockfile)

  echo "== [$side] stage harness =="
  if [[ "$side" == head ]]; then
    (cd "$appdir" && python3 scripts/performance/ios/harness/stage.py "$appdir")
  else
    (cd "$appdir" && python3 scripts/performance/ios/harness/stage.py "$appdir")
    cp "$ROOT/scripts/performance/scenarios/text.tsx" "$appdir/apps/example/src/performance/text.tsx"
    python3 - "$appdir/scripts/performance/ios/harness/entry.tsx" <<'PY'
from pathlib import Path
import sys
p = Path(sys.argv[1])
s = p.read_text()
if "prepareTextUpdate" not in s:
    s = s.replace("import { prepareMount, prepareUpdate } from './render'\n", "import { prepareMount, prepareUpdate } from './render'\nimport { prepareTextUpdate } from './text'\n")
    s = s.replace("  for (const [name, prepare] of [['mount', prepareMount], ['update', prepareUpdate]] as const) {\n", "  const workloads = [\n    ['mount', prepareMount],\n    ['update', prepareUpdate],\n    ['text-update-label', () => prepareTextUpdate('label')],\n    ['text-update-core-text', () => prepareTextUpdate('core-text')],\n  ] as const\n  for (const [name, prepare] of workloads) {\n")
p.write_text(s)
PY
    python3 - "$appdir/scripts/performance/ios/harness/run.py" <<'PY'
from pathlib import Path
import sys
p = Path(sys.argv[1])
s = p.read_text()
if 'WORKLOADS =' not in s:
    s = s.replace('import time\n\n\nclass ReportHandler', 'import time\n\nWORKLOADS = ["mount", "update", "text-update-label", "text-update-core-text"]\n\n\nclass ReportHandler')
    s = s.replace('    if tests != [(["mount"], "passed", []), (["update"], "passed", [])]:\n        raise ValueError(f"Expected both renderer workloads to pass: {tests}")\n    windows = report["windows"]\n    if [window["name"] for window in windows] != ["mount", "update"]:\n        raise ValueError("Missing or unexpected SDK timing windows")\n    if windows[0]["threadId"] != windows[1]["threadId"]:\n        raise ValueError("The workloads ran on different Hermes threads")\n', '    if tests != [([name], "passed", []) for name in WORKLOADS]:\n        raise ValueError(f"Expected every renderer workload to pass: {tests}")\n    windows = report["windows"]\n    if [window["name"] for window in windows] != WORKLOADS:\n        raise ValueError("Missing or unexpected SDK timing windows")\n    if len({window["threadId"] for window in windows}) != 1:\n        raise ValueError("The workloads ran on different Hermes threads")\n')
p.write_text(s)
PY
  fi

  echo "== [$side] build release iOS app =="
  (cd "$appdir/apps/example" && bun x nitro-ui ios --release --build-only)
}

run_harness() {
  local appdir="$1"
  local side="$2"
  local results="$3"
  local device
  device=$(xcrun simctl create "$DEVICE_NAME-$side" "$DEVTYPE" "$RUNTIME")
  trap 'xcrun simctl delete "$device" >/dev/null 2>&1 || true' RETURN
  xcrun simctl boot "$device"
  xcrun simctl bootstatus "$device" -b
  (cd "$appdir" && python3 scripts/performance/ios/harness/run.py "$device" "$BUNDLE" "$results")
  xcrun simctl shutdown "$device" || true
  xcrun simctl delete "$device" || true
  trap - RETURN
}

prepare_checkout base "$BASE_APP"
prepare_checkout head "$HEAD_APP"

stage_and_build "$BASE_APP" base
stage_and_build "$HEAD_APP" head

run_harness "$BASE_APP" base "$BASE_RESULTS"
run_harness "$HEAD_APP" head "$HEAD_RESULTS"

python3 - "$BASE_RESULTS" "$HEAD_RESULTS" <<'PY'
import json, os, statistics, sys
from pathlib import Path
base_dir = Path(sys.argv[1])
head_dir = Path(sys.argv[2])
keys = ["text-update-label", "text-update-core-text"]

def load(dirpath):
    launches = []
    for p in sorted(dirpath.glob('launch-*.json')):
        report = json.loads(p.read_text())
        launches.append({w['name']: w for w in report['windows']})
    return launches

def summarize(name, launches):
    elapsed = [launch[name]['elapsedMs'] for launch in launches]
    cpu = [launch[name]['threadCpuMs'] for launch in launches]
    return {
        'n': len(elapsed),
        'elapsed_ms': elapsed,
        'cpu_ms': cpu,
        'median_elapsed_ms': statistics.median(elapsed),
        'median_cpu_ms': statistics.median(cpu),
    }

base = load(base_dir)
head = load(head_dir)
for side, launches in [('base', base), ('head', head)]:
    print(f'[{side}]')
    for k in keys:
        s = summarize(k, launches)
        print(f"  {k}: n={s['n']} elapsed_ms={s['elapsed_ms']} median={s['median_elapsed_ms']:.2f} cpu_ms={s['cpu_ms']} median_cpu={s['median_cpu_ms']:.2f}")
    ratio = summarize('text-update-label', launches)['median_elapsed_ms'] / summarize('text-update-core-text', launches)['median_elapsed_ms']
    print(f"  speedup(label/core-text by elapsed median)={ratio:.2f}x")
print('env:')
os.system('sw_vers')
os.system('xcodebuild -version')
os.system('bun --version')
os.system('python3 --version')
PY
