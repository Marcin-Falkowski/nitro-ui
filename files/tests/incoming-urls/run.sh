#!/usr/bin/env bash
set -u
SRC=packages/nitro-ui-runtime/Sources/NitroUIRuntime
T=tests/incoming-urls
OUT="${EVIDENCE_DIR:-/tmp}"
[ -f "$SRC/IncomingURLs.swift" ] || { echo "ABSENT: $SRC/IncomingURLs.swift does not exist on this revision"; exit 3; }
W=$(mktemp -d)
ARCH=$(uname -m)
SIMSDK=$(xcrun --sdk iphonesimulator --show-sdk-path)
MSDK=$(xcrun --sdk macosx --show-sdk-path)
TSIM="$ARCH-apple-ios16.0-simulator"
rc=0

echo "=== 1. Swift 6 typecheck for $TSIM"
mkdir -p "$W/sim"
xcrun swiftc -emit-module -parse-as-library -module-name NitroUIRenderer -sdk "$SIMSDK" -target "$TSIM" -swift-version 6 "$T/Empty.swift" -emit-module-path "$W/sim/NitroUIRenderer.swiftmodule" > "$OUT/renderer-stub.log" 2>&1 || { echo 'HARNESS: stub module failed'; tail -n 20 "$OUT/renderer-stub.log"; exit 2; }
xcrun swiftc -typecheck -parse-as-library -module-name NitroUIRuntime -sdk "$SIMSDK" -target "$TSIM" -swift-version 6 \
  -enable-upcoming-feature InternalImportsByDefault -enable-upcoming-feature MemberImportVisibility -I "$W/sim" \
  "$SRC/IncomingURLs.swift" "$SRC/NitroUISceneDelegate.swift" "$T/Stubs.swift" > "$OUT/typecheck.log" 2>&1
tc=$?
echo "typecheck exit: $tc; errors: $(grep -c 'error:' "$OUT/typecheck.log"); warnings: $(grep -c 'warning:' "$OUT/typecheck.log")"
grep -E 'error:|warning:' "$OUT/typecheck.log" | grep -v Stubs.swift | head -n 20
[ $tc -eq 0 ] && echo 'PASS typecheck IncomingURLs.swift + NitroUISceneDelegate.swift' || { echo 'FAIL typecheck'; rc=1; }

echo "=== 2. Relay behavior"
ran=0
if xcrun swiftc -parse-as-library -module-name NitroUIRuntime -sdk "$MSDK" -target "$ARCH-apple-ios16.0-macabi" -swift-version 5 \
    "$SRC/IncomingURLs.swift" "$T/BehaviorMain.swift" -o "$W/behavior-cat" > "$OUT/build-catalyst.log" 2>&1; then
  perl -e 'alarm 60; exec @ARGV' "$W/behavior-cat" > "$OUT/behavior.log" 2>&1
  br=$?
  echo "catalyst run exit: $br"
  if [ $br -eq 0 ] || [ $br -eq 1 ]; then ran=1; fi
else
  echo 'catalyst build failed:'; grep 'error:' "$OUT/build-catalyst.log" | head -n 10
fi
if [ $ran -eq 0 ]; then
  echo 'Falling back to the iOS simulator'
  xcrun swiftc -parse-as-library -module-name NitroUIRuntime -sdk "$SIMSDK" -target "$TSIM" -swift-version 5 \
    "$SRC/IncomingURLs.swift" "$T/BehaviorMain.swift" -o "$W/behavior-sim" > "$OUT/build-sim.log" 2>&1 || { echo 'HARNESS: sim build failed'; grep 'error:' "$OUT/build-sim.log" | head; exit 2; }
  UDID=$(xcrun simctl list devices available -j | python3 -c 'import json,sys; d=json.load(sys.stdin)["devices"]; print(next(x["udid"] for k,v in d.items() if "iOS" in k for x in v if "iPhone" in x["name"]))')
  xcrun simctl boot "$UDID" >/dev/null 2>&1; xcrun simctl bootstatus "$UDID" -b > /dev/null 2>&1
  xcrun simctl spawn "$UDID" "$W/behavior-sim" > "$OUT/behavior.log" 2>&1
  br=$?
  echo "simulator run exit: $br"
  [ $br -eq 0 ] || [ $br -eq 1 ] || { echo 'HARNESS: behavior binary did not run'; tail -n 20 "$OUT/behavior.log"; exit 2; }
fi
grep -E '^(PASS|FAIL|INFO)' "$OUT/behavior.log"
grep -q '^FAIL' "$OUT/behavior.log" && rc=1
grep -q '^PASS' "$OUT/behavior.log" || { echo 'HARNESS: no assertions ran'; exit 2; }
exit $rc
