#!/bin/bash
set -uo pipefail
REPO="$(pwd)"
LABEL="$REPO/packages/nitro-ui-renderer/Sources/NitroUIRenderer/Components/LabelView.swift"
if grep -q 'var background: CGColor?' "$LABEL"; then MODE=layer; else MODE=view; fi
echo "Checkout setter path: $MODE (view=base label.backgroundColor, layer=head layer.backgroundColor)"
WORK=$(mktemp -d /tmp/bgbench.XXXXXX)
cp -R "$REPO/bench/." "$WORK/"
printf 'enum BenchMode { static let mode = "%s" }\n' "$MODE" > "$WORK/Tests/BgBenchTests/Mode.swift"
SIM=$(xcrun simctl list devices available | grep -E '^\s+iPhone' | head -1 | grep -oE '[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}')
echo "Simulator: $SIM"
cd "$WORK"
SCHEME=BgBench-Package
xcodebuild -list 2>/dev/null | grep -q 'BgBench-Package' || SCHEME=BgBench
xcodebuild test -scheme "$SCHEME" -configuration Release -destination "id=$SIM" -derivedDataPath "$WORK/dd" > "$WORK/log.txt" 2>&1
RC=$?
grep 'BGBENCH' "$WORK/log.txt" || tail -60 "$WORK/log.txt"
echo "xcodebuild exit=$RC"
echo '--- environment ---'
sw_vers; xcodebuild -version; uname -m
xcrun simctl list devices available | grep "$SIM"
xcrun simctl list runtimes | grep -i ios
