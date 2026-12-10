#!/bin/bash
set -u
E="${EVIDENCE_DIR:-/tmp/evidence}"
mkdir -p "$E"
D=packages/nitro-ui-cli/tmp-swiftcheck
bun "$D/gen.ts" "$E" || { echo 'GENERATION FAILED'; exit 2; }
SDK=$(xcrun --sdk iphonesimulator --show-sdk-path)
ARCH=$(uname -m)
T="$ARCH-apple-ios16.0-simulator"
B=$(mktemp -d)
xcrun swiftc -version 2>&1 | head -2
echo "sdk=$SDK target=$T"
xcrun swiftc -sdk "$SDK" -target "$T" -swift-version 5 -parse-as-library -emit-module -module-name NitroWidgetsExtension -emit-module-path "$B/NitroWidgetsExtension.swiftmodule" "$D/stub/Ext.swift" > "$E/stub-ext.log" 2>&1 || { echo 'STUB Ext FAILED (harness)'; head -30 "$E/stub-ext.log"; exit 3; }
xcrun swiftc -sdk "$SDK" -target "$T" -swift-version 5 -parse-as-library -I "$B" -emit-module -module-name NitroUIAppWidgets -emit-module-path "$B/NitroUIAppWidgets.swiftmodule" "$D/stub/App.swift" > "$E/stub-app.log" 2>&1 || { echo 'STUB App FAILED (harness)'; head -30 "$E/stub-app.log"; exit 3; }
status=0
for f in example all; do
  xcrun swiftc -sdk "$SDK" -target "$T" -swift-version 6 -enable-upcoming-feature MemberImportVisibility -parse-as-library -typecheck -I "$B" -module-name NitroUIWidgets "$E/$f.swift" > "$E/$f.log" 2>&1
  rc=$?
  echo "=== $f.swift typecheck exit=$rc errors=$(grep -c 'error:' "$E/$f.log") warnings=$(grep -c 'warning:' "$E/$f.log")"
  grep -E 'error:' "$E/$f.log" | sed "s#$E/##" | sort | uniq | head -25
  grep -E 'warning:' "$E/$f.log" | sed "s#$E/##" | sort | uniq | head -8
  [ $rc -ne 0 ] && status=1
done
exit $status
