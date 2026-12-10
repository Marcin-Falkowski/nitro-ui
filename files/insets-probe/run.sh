set -u
EV="${EVIDENCE_DIR:-/tmp/evidence}"; mkdir -p "$EV"
B="$(pwd)/insets-probe/build"; rm -rf "$B"; mkdir -p "$B/fixture" "$B/InsetsProbe.app"
SRC=packages/nitro-ui-renderer/Sources/NitroUIRenderer/CustomViewController.swift
sed -E 's/^internal import NitroModules$//; s/^internal import UIKit$/import UIKit/' "$SRC" > "$B/fixture/CustomViewController.swift"
if grep -q safeAreaInsetsForReact "$SRC"; then
  echo 'func reactTop(_ c: CustomViewController) -> Double? { c.safeAreaInsetsForReact.top }' > "$B/fixture/ReactTop.swift"; echo "VARIANT head"
else
  echo 'func reactTop(_ c: CustomViewController) -> Double? { nil }' > "$B/fixture/ReactTop.swift"; echo "VARIANT base"
fi
cp insets-probe/Harness.swift insets-probe/Doubles.swift "$B/fixture/"
ARCH=$(uname -m)
xcrun -sdk iphonesimulator swiftc -target "$ARCH-apple-ios17.0-simulator" -swift-version 5 -parse-as-library -module-name InsetsProbe -Onone -o "$B/InsetsProbe.app/InsetsProbe" "$B"/fixture/*.swift > "$EV/compile.log" 2>&1 || { echo COMPILE_FAILED; tail -40 "$EV/compile.log"; exit 2; }
cp insets-probe/Info.plist "$B/InsetsProbe.app/Info.plist"
codesign -s - --force "$B/InsetsProbe.app" > /dev/null 2>&1 || echo 'codesign warning'
UDID=$(cat insets-probe/.udid)
xcrun simctl bootstatus "$UDID" -b > /dev/null
xcrun simctl install "$UDID" "$B/InsetsProbe.app" || { echo INSTALL_FAILED; exit 3; }
LOG="$EV/app.log"
xcrun simctl launch --console-pty --terminate-running-process "$UDID" com.example.insetsprobe > "$LOG" 2>&1 &
PID=$!
for i in $(seq 1 120); do grep -q 'DONE' "$LOG" 2>/dev/null && break; sleep 1; done
sleep 1; kill $PID 2>/dev/null
tr -d '\r' < "$LOG" | grep -E 'RESULT|CHECK|DONE' | head -40
echo "EMIT lines total: $(grep -c EMIT "$LOG")"
grep -q 'DONE failures=0' "$LOG" || { echo 'PROBE_FAILED_OR_INCOMPLETE'; tail -20 "$LOG"; exit 1; }
