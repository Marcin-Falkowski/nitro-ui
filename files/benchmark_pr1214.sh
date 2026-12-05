#!/usr/bin/env bash
set -euo pipefail

ROOT=$(pwd)
OUT_BASE="$ROOT/perf-base"
OUT_HEAD="$ROOT/perf-head"
TMP_BASE="$ROOT/.bench-base"
TMP_HEAD="$ROOT/.bench-head"

rm -rf "$OUT_BASE" "$OUT_HEAD" "$TMP_BASE" "$TMP_HEAD"
mkdir -p "$OUT_BASE" "$OUT_HEAD"

echo "== Environment =="
uname -a
sw_vers || true
xcodebuild -version
python3 --version
bun --version
node --version || true

# Create sibling checkouts for comparable base/head runs.
git worktree add "$TMP_BASE" base >/dev/null
trap 'git worktree remove -f "$TMP_BASE" >/dev/null 2>&1 || true; git worktree remove -f "$TMP_HEAD" >/dev/null 2>&1 || true' EXIT

git worktree add "$TMP_HEAD" HEAD >/dev/null

run_one() {
  local checkout="$1"
  local outdir="$2"
  local label="$3"

  echo "== $label: install dependencies =="
  (cd "$checkout" && bun install --frozen-lockfile)

  echo "== $label: stage iOS harness workloads =="
  (cd "$checkout" && python3 scripts/performance/ios/harness/stage.py "$checkout")

  echo "== $label: boot simulator =="
  local runtime devtype device bundle app_path
  runtime=$(xcrun simctl list runtimes | awk -F '[()]' '/iOS 27\./ && /com.apple.CoreSimulator.SimRuntime.iOS-27/ {print $2; exit}')
  if [[ -z "${runtime:-}" ]]; then
    runtime=$(xcrun simctl list runtimes | awk -F '[()]' '/iOS/ && /com.apple.CoreSimulator.SimRuntime.iOS-/ {print $2}' | tail -n1)
  fi
  devtype=$(xcrun simctl list devicetypes | awk -F '[()]' '/iPhone 17/ {print $2; exit}')
  if [[ -z "${devtype:-}" ]]; then
    devtype=$(xcrun simctl list devicetypes | awk -F '[()]' '/iPhone/ {print $2; exit}')
  fi
  device=$(xcrun simctl create "NitroUI Bench ${label}" "$devtype" "$runtime")
  trap 'xcrun simctl delete "$device" >/dev/null 2>&1 || true' RETURN
  xcrun simctl boot "$device"
  xcrun simctl bootstatus "$device" -b

  echo "== $label: build release app =="
  (cd "$checkout/apps/example" && xcodebuild \
    -project "NitroUI Example.xcodeproj" \
    -scheme "NitroUI Example" \
    -configuration Release \
    -destination "id=$device" \
    -derivedDataPath "$checkout/.derived" \
    build > "$outdir/build.log" 2>&1)

  app_path=$(find "$checkout/.derived/Build/Products/Release-iphonesimulator" -maxdepth 1 -name '*.app' | head -n1)
  bundle=$(/usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "$app_path/Info.plist")

  echo "== $label: install app =="
  xcrun simctl install "$device" "$app_path"

  echo "== $label: run harness 3 launches =="
  (cd "$checkout" && python3 scripts/performance/ios/harness/run.py "$device" "$bundle" "$outdir") | tee "$outdir/runner.log"

  echo "== $label: summarize text workloads =="
  python3 - <<'PY' "$outdir" "$label"
import json, pathlib, statistics, sys
out = pathlib.Path(sys.argv[1])
label = sys.argv[2]
ms = {"text-update-label": [], "text-update-core-text": []}
cpu = {"text-update-label": [], "text-update-core-text": []}
for path in sorted(out.glob('launch-*.json')):
    report = json.loads(path.read_text())
    for window in report['windows']:
        name = window['name']
        if name in ms:
            ms[name].append(window['elapsedMs'])
            cpu[name].append(window['threadCpuMs'])
print(label)
for name in ("text-update-label", "text-update-core-text"):
    print(name, "samples=", len(ms[name]), "elapsed_ms=", ms[name], "thread_cpu_ms=", cpu[name], "median_elapsed_ms=", statistics.median(ms[name]), "median_thread_cpu_ms=", statistics.median(cpu[name]))
PY

  xcrun simctl delete "$device" >/dev/null 2>&1 || true
  trap - RETURN
}

run_one "$TMP_BASE" "$OUT_BASE" base
run_one "$TMP_HEAD" "$OUT_HEAD" head

python3 - <<'PY' "$OUT_BASE" "$OUT_HEAD"
import json, pathlib, statistics, sys

def collect(root):
    root = pathlib.Path(root)
    values = {}
    for workload in ("text-update-label", "text-update-core-text"):
        elapsed, cpu = [], []
        for path in sorted(root.glob('launch-*.json')):
            report = json.loads(path.read_text())
            for window in report['windows']:
                if window['name'] == workload:
                    elapsed.append(window['elapsedMs'])
                    cpu.append(window['threadCpuMs'])
        values[workload] = {
            'samples': len(elapsed),
            'elapsed_ms': elapsed,
            'thread_cpu_ms': cpu,
            'median_elapsed_ms': statistics.median(elapsed) if elapsed else None,
            'median_thread_cpu_ms': statistics.median(cpu) if cpu else None,
        }
    return values

base = collect(sys.argv[1])
head = collect(sys.argv[2])
print("== Final summary ==")
print(json.dumps({'base': base, 'head': head}, indent=2))
PY
