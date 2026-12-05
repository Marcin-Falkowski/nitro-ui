set -euo pipefail

ROOT=$(pwd)
OUT="$ROOT/benchmark-out"
BASE_DIR="$OUT/base"
HEAD_DIR="$OUT/head"
RESULTS="$OUT/results"
mkdir -p "$OUT" "$RESULTS"

prepare_checkout() {
  local side="$1"
  local dir="$2"
  rm -rf "$dir"
  mkdir -p "$dir"
  git archive --format=tar "$side" | tar -xf - -C "$dir"
}

prepare_and_build() {
  local dir="$1"
  local tag="$2"
  pushd "$dir" >/dev/null
  bun install --frozen-lockfile
  python3 scripts/performance/ios/harness/stage.py .
  export XCODE_XCCONFIG_FILE="$PWD/simulator.xcconfig"
  cat > "$XCODE_XCCONFIG_FILE" <<'EOF'
CODE_SIGNING_ALLOWED = NO
CODE_SIGNING_REQUIRED = NO
CODE_SIGN_IDENTITY =
EOF
  bun run packages/nitro-ui-cli/src/cli.ts ios --root apps/example --release --build-only > "$RESULTS/${tag}-build.log" 2>&1
  popd >/dev/null
}

boot_device() {
  local name="$1"
  local runtime
  runtime=$(xcrun simctl list runtimes -j | python3 - <<'PY'
import json,sys
runtimes=json.load(sys.stdin)["runtimes"]
ios=[r for r in runtimes if r.get("platform") == "iOS" and r.get("isAvailable")]
ios.sort(key=lambda r: r.get("version",""))
print(ios[-1]["identifier"])
PY
)
  local devtype="com.apple.CoreSimulator.SimDeviceType.iPhone-17"
  local udid
  udid=$(xcrun simctl create "$name" "$devtype" "$runtime")
  xcrun simctl boot "$udid"
  xcrun simctl bootstatus "$udid" -b
  echo "$udid"
}

install_and_run() {
  local dir="$1"
  local tag="$2"
  local udid="$3"
  local app
  app=$(find "$dir/apps/example/.nitro/ios/build/Build/Products/Release-iphonesimulator" -maxdepth 1 -name '*.app' | head -n 1)
  test -n "$app"
  local bundle
  bundle=$(/usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "$app/Info.plist")
  xcrun simctl install "$udid" "$app"
  python3 "$dir/scripts/performance/ios/harness/run.py" "$udid" "$bundle" "$RESULTS/$tag" | tee "$RESULTS/${tag}-driver.log"
}

summarize() {
  python3 - <<'PY'
import json, pathlib, platform, subprocess, statistics
root = pathlib.Path('benchmark-out/results')
for tag in ('base','head'):
    launches = []
    for p in sorted((root / tag).glob('launch-*.json')):
        report = json.loads(p.read_text())
        by_name = {w['name']: w for w in report['windows']}
        launches.append({
            'label_elapsed': by_name['text-update-label']['elapsedMs'],
            'label_cpu': by_name['text-update-label']['threadCpuMs'],
            'core_elapsed': by_name['text-update-core-text']['elapsedMs'],
            'core_cpu': by_name['text-update-core-text']['threadCpuMs'],
        })
    print(tag)
    print('samples', len(launches))
    print('label_elapsed_ms', [round(x['label_elapsed'], 3) for x in launches])
    print('core_elapsed_ms', [round(x['core_elapsed'], 3) for x in launches])
    print('label_cpu_ms', [round(x['label_cpu'], 3) for x in launches])
    print('core_cpu_ms', [round(x['core_cpu'], 3) for x in launches])
    print('median_label_elapsed_ms', round(statistics.median(x['label_elapsed'] for x in launches), 3))
    print('median_core_elapsed_ms', round(statistics.median(x['core_elapsed'] for x in launches), 3))
    print('median_label_cpu_ms', round(statistics.median(x['label_cpu'] for x in launches), 3))
    print('median_core_cpu_ms', round(statistics.median(x['core_cpu'] for x in launches), 3))
    print('elapsed_reduction_pct', round((1 - statistics.median(x['core_elapsed'] for x in launches) / statistics.median(x['label_elapsed'] for x in launches)) * 100, 2))
    print('cpu_reduction_pct', round((1 - statistics.median(x['core_cpu'] for x in launches) / statistics.median(x['label_cpu'] for x in launches)) * 100, 2))
print('env_macos', platform.mac_ver()[0])
print('env_machine', platform.machine())
print('xcode', subprocess.check_output(['xcodebuild','-version'], text=True).strip().replace('\n',' | '))
print('bun', subprocess.check_output(['bun','--version'], text=True).strip())
print('python', platform.python_version())
print('simulators')
print(subprocess.check_output(['xcrun','simctl','list','devices'], text=True))
PY
}

prepare_checkout base "$BASE_DIR"
prepare_checkout head "$HEAD_DIR"
prepare_and_build "$BASE_DIR" base
prepare_and_build "$HEAD_DIR" head
UDID=$(boot_device "Nitro UI Text Harness")
trap 'xcrun simctl delete "$UDID"' EXIT
install_and_run "$BASE_DIR" base "$UDID"
install_and_run "$HEAD_DIR" head "$UDID"
summarize
