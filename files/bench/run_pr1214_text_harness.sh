#!/usr/bin/env bash
set -euo pipefail

ROOT=$(pwd)
DEVICE_NAME="Nitro UI PR1214 Text Harness"
RUNTIME="com.apple.CoreSimulator.SimRuntime.iOS-27-0"
DEVTYPE="com.apple.CoreSimulator.SimDeviceType.iPhone-17"
OUT_BASE="${ROOT}/bench/out"
BASE_OUT="${OUT_BASE}/base"
HEAD_OUT="${OUT_BASE}/head"
PORT=19875

rm -rf "$OUT_BASE"
mkdir -p "$BASE_OUT" "$HEAD_OUT"

cleanup() {
  if [[ -n "${DEVICE:-}" ]]; then
    xcrun simctl shutdown "$DEVICE" >/dev/null 2>&1 || true
    xcrun simctl delete "$DEVICE" >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT

DEVICE=$(xcrun simctl create "$DEVICE_NAME" "$DEVTYPE" "$RUNTIME")
xcrun simctl boot "$DEVICE"
xcrun simctl bootstatus "$DEVICE" -b

run_side() {
  local side=$1
  local outdir=$2

  echo "== $side: install deps/build prep =="
  bun install --frozen-lockfile
  python3 scripts/performance/ios/harness/stage.py --checkout "$ROOT"

  echo "== $side: build Release example app =="
  export XCODE_XCCONFIG_FILE="$outdir/simulator.xcconfig"
  printf 'CODE_SIGNING_ALLOWED = NO\n' > "$XCODE_XCCONFIG_FILE"
  bun run nitro-ui ios --release --build-only > "$outdir/build.log" 2>&1

  local app="apps/example/build/Build/Products/Release-iphonesimulator/NitroUI Example.app"
  if [[ ! -d "$app" ]]; then
    echo "Missing built app at $app" >&2
    exit 1
  fi

  echo "== $side: install app =="
  xcrun simctl uninstall "$DEVICE" com.margelo.nitroui.example >/dev/null 2>&1 || true
  xcrun simctl install "$DEVICE" "$app"

  echo "== $side: run 3 launches =="
  python3 scripts/performance/ios/harness/run.py "$DEVICE" com.margelo.nitroui.example "$outdir/runs" | tee "$outdir/run.log"
}

summarize() {
  local label=$1
  local dir=$2
  python3 - "$label" "$dir" <<'PY'
import json, os, statistics, sys
label, d = sys.argv[1], sys.argv[2]
metrics = {"text-update-label": {"elapsedMs": [], "threadCpuMs": []}, "text-update-core-text": {"elapsedMs": [], "threadCpuMs": []}}
for i in range(1, 4):
    with open(os.path.join(d, "runs", f"launch-{i}.json")) as f:
        report = json.load(f)
    for w in report["windows"]:
        if w["name"] in metrics:
            metrics[w["name"]]["elapsedMs"].append(w["elapsedMs"])
            metrics[w["name"]]["threadCpuMs"].append(w["threadCpuMs"])
print(f"[{label}] sample_count=3")
for name in ("text-update-label", "text-update-core-text"):
    e = metrics[name]["elapsedMs"]
    c = metrics[name]["threadCpuMs"]
    print(f"[{label}] {name} elapsedMs samples={e} median={statistics.median(e):.3f} min={min(e):.3f} max={max(e):.3f}")
    print(f"[{label}] {name} threadCpuMs samples={c} median={statistics.median(c):.3f} min={min(c):.3f} max={max(c):.3f}")
base = statistics.median(metrics["text-update-label"]["elapsedMs"])
core = statistics.median(metrics["text-update-core-text"]["elapsedMs"])
print(f"[{label}] core_vs_label_elapsed_change_pct={(core/base-1)*100:.2f}")
base = statistics.median(metrics["text-update-label"]["threadCpuMs"])
core = statistics.median(metrics["text-update-core-text"]["threadCpuMs"])
print(f"[{label}] core_vs_label_cpu_change_pct={(core/base-1)*100:.2f}")
PY
}

run_side base "$BASE_OUT"
run_side head "$HEAD_OUT"

summarize base "$BASE_OUT"
summarize head "$HEAD_OUT"

printf 'environment\n'
sw_vers || true
xcodebuild -version || true
bun --version || true
python3 --version || true
xcrun simctl getenv "$DEVICE" SIMULATOR_RUNTIME_VERSION || true
xcrun simctl list devices "$DEVICE" || true
