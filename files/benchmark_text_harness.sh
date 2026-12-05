#!/bin/bash
set -euo pipefail

ROOT=$(pwd)
OUT="$ROOT/bench-out"
BASE_OUT="$OUT/base"
HEAD_OUT="$OUT/head"
DEVICE_NAME="Nitro UI Harness"
DEVICE_TYPE="com.apple.CoreSimulator.SimDeviceType.iPhone-17"
RUNTIME="com.apple.CoreSimulator.SimRuntime.iOS-27-0"
BUNDLE="com.margelo.nitroui.example"

run_one_side() {
  SIDE="$1"
  SIDE_OUT="$2"
  rm -rf "$SIDE_OUT"
  mkdir -p "$SIDE_OUT"

  if [ "$SIDE" = "base" ]; then
    git checkout -- .
    git checkout base -- .
  fi

  bun install --frozen-lockfile
  python3 scripts/performance/ios/harness/stage.py .
  export XCODE_XCCONFIG_FILE="$SIDE_OUT/simulator.xcconfig"
  cat > "$XCODE_XCCONFIG_FILE" <<'EOF'
CODE_SIGNING_ALLOWED = NO
CODE_SIGNING_REQUIRED = NO
CODE_SIGN_IDENTITY =
EOF

  bun run packages/nitro-ui-cli/src/cli.ts ios --root apps/example --release --build-only > "$SIDE_OUT/build.log" 2>&1

  DEVICE=$(xcrun simctl create "$DEVICE_NAME" "$DEVICE_TYPE" "$RUNTIME")
  trap 'xcrun simctl delete "$DEVICE" || true' RETURN
  xcrun simctl boot "$DEVICE"
  xcrun simctl bootstatus "$DEVICE" -b

  APP_PATH=$(find ~/Library/Developer/Xcode/DerivedData -path '*Build/Products/Release-iphonesimulator/NitroUIExample.app' | tail -n 1)
  if [ -z "$APP_PATH" ]; then
    echo "App not found" >&2
    exit 1
  fi
  xcrun simctl install "$DEVICE" "$APP_PATH"

  python3 scripts/performance/ios/harness/run.py "$DEVICE" "$BUNDLE" "$SIDE_OUT/results" | tee "$SIDE_OUT/run.log"

  python3 - <<'PY' "$SIDE_OUT/results"
import json, pathlib, statistics, sys
root = pathlib.Path(sys.argv[1])
rows = {}
for p in sorted(root.glob('launch-*.json')):
    report = json.loads(p.read_text())
    for w in report['windows']:
        rows.setdefault(w['name'], {'elapsedMs': [], 'threadCpuMs': []})
        rows[w['name']]['elapsedMs'].append(w['elapsedMs'])
        rows[w['name']]['threadCpuMs'].append(w['threadCpuMs'])
for name, vals in rows.items():
    print(name,
          'samples=', len(vals['elapsedMs']),
          'elapsedMs=', vals['elapsedMs'], 'median=', statistics.median(vals['elapsedMs']),
          'threadCpuMs=', vals['threadCpuMs'], 'median=', statistics.median(vals['threadCpuMs']))
PY
}

run_one_side head "$HEAD_OUT"

git checkout -- .
git checkout base -- .
run_one_side base "$BASE_OUT"

echo '--- environment ---'
sw_vers || true
xcodebuild -version || true
bun --version || true
python3 --version || true
xcrun simctl list runtimes | grep 'iOS 27' || true
