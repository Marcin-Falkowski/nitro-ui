set -euo pipefail

ROOT=$(pwd)
OUT_BASE="$ROOT/bench-out/base"
OUT_HEAD="$ROOT/bench-out/head"
TMPDIR_RUN="$ROOT/bench-tmp"
mkdir -p "$TMPDIR_RUN"

log_env() {
  echo "env: macOS $(sw_vers -productVersion)"
  echo "env: Xcode $(xcodebuild -version | tr '\n' ' ' | sed 's/  */ /g')"
  echo "env: Bun $(bun --version)"
  echo "env: Python $(python3 --version 2>&1)"
  echo "env: Node $(node --version 2>/dev/null || echo missing)"
}

build_and_run() {
  local side="$1"
  local outdir="$2"
  rm -rf "$outdir"
  mkdir -p "$outdir"

  python3 scripts/performance/ios/harness/stage.py .
  bun install --frozen-lockfile

  export XCODE_XCCONFIG_FILE="$TMPDIR_RUN/simulator.xcconfig"
  cat > "$XCODE_XCCONFIG_FILE" <<'EOF'
CODE_SIGNING_ALLOWED = NO
CODE_SIGNING_REQUIRED = NO
CODE_SIGN_IDENTITY =
EOF

  bun run nitro-ui ios --release --build-only > "$outdir/build.log" 2>&1

  local device
  device=$(xcrun simctl create "Nitro UI Harness $side" com.apple.CoreSimulator.SimDeviceType.iPhone-17 com.apple.CoreSimulator.SimRuntime.iOS-27-0)
  trap 'xcrun simctl delete "$device" >/dev/null 2>&1 || true' RETURN
  xcrun simctl boot "$device" > /dev/null
  xcrun simctl bootstatus "$device" -b

  local app
  app=$(find "$ROOT/apps/example/.nitro/ios/build/Build/Products/Release-iphonesimulator" -maxdepth 1 -name '*.app' | head -n 1)
  test -n "$app"
  xcrun simctl install "$device" "$app" > /dev/null

  local bundle
  bundle=$(/usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "$app/Info.plist")

  python3 scripts/performance/ios/harness/run.py "$device" "$bundle" "$outdir/raw" | tee "$outdir/run.log"

  python3 - <<'PY' "$outdir"
import json, pathlib, statistics, sys
out = pathlib.Path(sys.argv[1])
launches = []
for p in sorted((out / 'raw').glob('launch-*.json')):
    report = json.loads(p.read_text())
    by_name = {w['name']: w for w in report['windows']}
    launches.append({
        'label_elapsed': by_name['text-update-label']['elapsedMs'],
        'label_cpu': by_name['text-update-label']['threadCpuMs'],
        'core_elapsed': by_name['text-update-core-text']['elapsedMs'],
        'core_cpu': by_name['text-update-core-text']['threadCpuMs'],
    })
print(f'samples={len(launches)}')
for i, s in enumerate(launches, 1):
    print(f'launch {i}: label elapsed={s["label_elapsed"]:.3f} ms cpu={s["label_cpu"]:.3f} ms | core-text elapsed={s["core_elapsed"]:.3f} ms cpu={s["core_cpu"]:.3f} ms')
for key in ['label_elapsed','core_elapsed','label_cpu','core_cpu']:
    vals = [s[key] for s in launches]
    print(f'{key}: median={statistics.median(vals):.3f} ms min={min(vals):.3f} ms max={max(vals):.3f} ms')
print(f'elapsed_speedup_median={statistics.median([s["label_elapsed"] for s in launches]) / statistics.median([s["core_elapsed"] for s in launches]):.3f}x')
print(f'cpu_speedup_median={statistics.median([s["label_cpu"] for s in launches]) / statistics.median([s["core_cpu"] for s in launches]):.3f}x')
PY

  xcrun simctl shutdown "$device" > /dev/null || true
  xcrun simctl delete "$device" > /dev/null || true
  trap - RETURN
}

log_env

echo '=== base ==='
git checkout --quiet base
build_and_run base "$OUT_BASE"

echo '=== head ==='
git checkout --quiet head
build_and_run head "$OUT_HEAD"

log_env
