#!/usr/bin/env bash
set -euo pipefail

ROOT=$(pwd)
BASE_DIR="$ROOT/base-checkout"
HEAD_DIR="$ROOT/head-checkout"
DEVICE_NAME="Nitro UI Harness"
RUNTIME="com.apple.CoreSimulator.SimRuntime.iOS-27-0"
DEVTYPE="com.apple.CoreSimulator.SimDeviceType.iPhone-17"

json_get() {
  /usr/bin/python3 - "$1" "$2" <<'PY'
import json, sys
path, expr = sys.argv[1], sys.argv[2]
with open(path) as f:
    data = json.load(f)
parts = expr.split('.')
cur = data
for p in parts:
    if p.isdigit():
        cur = cur[int(p)]
    else:
        cur = cur[p]
print(cur)
PY
}

prepare_checkout() {
  local dir="$1"
  local side="$2"
  mkdir -p "$dir"
  if [[ ! -d "$dir/.git" ]]; then
    git clone . "$dir" >/dev/null 2>&1
  fi
  git -C "$dir" checkout --force "$side" >/dev/null 2>&1
  git -C "$dir" clean -ffd >/dev/null 2>&1
  python3 "$dir/scripts/performance/ios/harness/stage.py" "$dir"
  (cd "$dir" && bun install --frozen-lockfile)
}

build_release() {
  local dir="$1"
  local log="$2"
  (
    cd "$dir/apps/example"
    export XCODE_XCCONFIG_FILE="$TMPDIR/simulator.xcconfig"
    cat > "$XCODE_XCCONFIG_FILE" <<'EOF'
CODE_SIGNING_ALLOWED = NO
CODE_SIGNING_REQUIRED = NO
CODE_SIGN_IDENTITY =
EOF
    bun run nitro-ui ios --release --build-only > "$log" 2>&1
  )
}

run_three_launches() {
  local dir="$1"
  local tag="$2"
  local outdir="$ROOT/results-$tag"
  rm -rf "$outdir"
  mkdir -p "$outdir"
  local bundle="com.margelo.nitroui.example"
  /usr/bin/python3 "$dir/scripts/performance/ios/harness/run.py" "$DEVICE_ID" "$bundle" "$outdir" | tee "$outdir/driver.log"
}

summarize() {
  local outdir="$1"
  local label="$2"
  /usr/bin/python3 - "$outdir" "$label" <<'PY'
import json, pathlib, statistics, sys
outdir = pathlib.Path(sys.argv[1])
label = sys.argv[2]
name_map = ["text-update-label", "text-update-core-text"]
rows = {k: {"elapsed": [], "cpu": []} for k in name_map}
for p in sorted(outdir.glob("launch-*.json")):
    report = json.loads(p.read_text())
    wins = {w["name"]: w for w in report["windows"]}
    for k in name_map:
        rows[k]["elapsed"].append(wins[k]["elapsedMs"])
        rows[k]["cpu"].append(wins[k]["threadCpuMs"])
print(label)
for k in name_map:
    e = rows[k]["elapsed"]
    c = rows[k]["cpu"]
    print(f"  {k}: n={len(e)} elapsed_ms={e} median={statistics.median(e):.3f} cpu_ms={c} median_cpu={statistics.median(c):.3f}")
if len(rows[name_map[0]]["elapsed"]) == len(rows[name_map[1]]["elapsed"]):
    ratios = [b/a for a, b in zip(rows[name_map[0]]["elapsed"], rows[name_map[1]]["elapsed"])]
    print(f"  paired elapsed ratio core-text/label={ratios}")
PY
}

prepare_checkout "$BASE_DIR" base
prepare_checkout "$HEAD_DIR" head

build_release "$BASE_DIR" "$ROOT/base-build.log"
build_release "$HEAD_DIR" "$ROOT/head-build.log"

DEVICE_ID=$(xcrun simctl create "$DEVICE_NAME" "$DEVTYPE" "$RUNTIME")
trap 'xcrun simctl delete "$DEVICE_ID" >/dev/null 2>&1 || true' EXIT
xcrun simctl boot "$DEVICE_ID"
xcrun simctl bootstatus "$DEVICE_ID" -b

run_three_launches "$BASE_DIR" base
run_three_launches "$HEAD_DIR" head

summarize "$ROOT/results-base" "BASE"
summarize "$ROOT/results-head" "HEAD"

printf '\nENV\n'
sw_vers
xcodebuild -version
bun --version
python3 --version
uname -a
xcrun simctl getenv "$DEVICE_ID" booted SIMULATOR_MODEL_IDENTIFIER || true
xcrun simctl list runtimes | grep 'iOS 27.0' || true
