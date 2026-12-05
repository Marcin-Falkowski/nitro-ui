#!/usr/bin/env bash
set -euo pipefail

# Usage: benchmark_text_renderer.sh /path/to/repo base|head
repo_root=$(cd "$1" && pwd)
side=${2:-head}
work_root=$(mktemp -d)
trap 'set +e; if [[ -n "${device:-}" ]]; then xcrun simctl shutdown "$device" >/dev/null 2>&1 || true; xcrun simctl delete "$device" >/dev/null 2>&1 || true; fi; rm -rf "$work_root"' EXIT

checkout="$work_root/$side"
cp -R "$repo_root" "$checkout"

if [[ "$side" == "base" ]]; then
  git -C "$checkout" checkout --quiet HEAD^ >/dev/null
fi

python3 "$checkout/scripts/performance/ios/harness/stage.py" "$checkout"
cd "$checkout"
bun install --frozen-lockfile

export XCODE_XCCONFIG_FILE="$work_root/simulator.xcconfig"
cat > "$XCODE_XCCONFIG_FILE" <<'EOF'
CODE_SIGNING_ALLOWED = NO
CODE_SIGNING_REQUIRED = NO
CODE_SIGN_IDENTITY =
EOF

build_log="$work_root/build-$side.log"
bun run nitro-ui ios --release --build-only > "$build_log" 2>&1 || { tail -100 "$build_log"; exit 1; }

app_path=$(find "$checkout" -path '*Build/Products/Release-iphonesimulator/*.app' | head -n 1)
if [[ -z "$app_path" ]]; then
  echo "Release app not found" >&2
  exit 1
fi

bundle_id=$(/usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "$app_path/Info.plist")
device=$(xcrun simctl create "NitroUI Harness $side" com.apple.CoreSimulator.SimDeviceType.iPhone-17 com.apple.CoreSimulator.SimRuntime.iOS-27-0)
xcrun simctl boot "$device" >/dev/null
xcrun simctl bootstatus "$device" -b
xcrun simctl install "$device" "$app_path"

out_dir="$work_root/out-$side"
python3 "$checkout/scripts/performance/ios/harness/run.py" "$device" "$bundle_id" "$out_dir"

python3 - <<'PY' "$out_dir" "$side"
import json, pathlib, statistics, platform, subprocess, sys
out = pathlib.Path(sys.argv[1])
side = sys.argv[2]
launches = []
for p in sorted(out.glob('launch-*.json')):
    launches.append(json.loads(p.read_text()))
rows = []
for report in launches:
    by_name = {w['name']: w for w in report['windows']}
    for name in ['text-update-label', 'text-update-core-text']:
        w = by_name[name]
        rows.append((name, w['elapsedMs'], w['threadCpuMs']))
for name in ['text-update-label', 'text-update-core-text']:
    elapsed = [r[1] for r in rows if r[0] == name]
    cpu = [r[2] for r in rows if r[0] == name]
    print(f'{side} {name} samples={len(elapsed)} elapsed_ms={elapsed} median_elapsed_ms={statistics.median(elapsed):.3f} cpu_ms={cpu} median_cpu_ms={statistics.median(cpu):.3f}')
print('env runner=macos')
print('env macOS=' + platform.mac_ver()[0])
print('env xcode=' + subprocess.check_output(['xcodebuild', '-version'], text=True).strip().replace('\n', ' | '))
print('env simctl=' + subprocess.check_output(['xcrun', 'simctl', 'list', 'runtimes', 'iOS', '-j'], text=True)[:400].replace('\n',' '))
PY