#!/bin/bash
set -u
E="${EVIDENCE_DIR:-/tmp/evidence}"
mkdir -p "$E"
bun .review/gen.ts "$E" > "$E/gen.log" 2>&1 || { echo "GENERATION FAILED (harness)"; tail -30 "$E/gen.log"; exit 2; }
cat "$E/gen.log"
SDK=$(xcrun --sdk iphonesimulator --show-sdk-path)
ARCH=$(uname -m); [ "$ARCH" = x86_64 ] || ARCH=arm64
xcrun swiftc --version 2>&1 | head -1
STUB="$E/stub"; mkdir -p "$STUB"
xcrun swiftc -emit-module -parse-as-library -module-name NitroUIAppWidgets -swift-version 5 \
  -target "$ARCH-apple-ios16.0-simulator" -sdk "$SDK" \
  -emit-module-path "$STUB/NitroUIAppWidgets.swiftmodule" .review/Stub.swift > "$E/stub.log" 2>&1 \
  || { echo "STUB MODULE FAILED (harness)"; grep -E 'error' "$E/stub.log" | head -30; exit 3; }
status=0
for f in example allparams; do
  xcrun swiftc -typecheck -parse-as-library -swift-version 6 -module-name NitroUIWidgets \
    -enable-upcoming-feature MemberImportVisibility \
    -target "$ARCH-apple-ios16.0-simulator" -sdk "$SDK" -I "$STUB" "$E/$f.swift" > "$E/$f.log" 2>&1
  rc=$?
  echo "== $f.swift: swiftc -typecheck exit $rc ($(grep -c 'error:' "$E/$f.log") errors, $(grep -c 'warning:' "$E/$f.log") warnings)"
  grep -E 'error:' "$E/$f.log" | sed "s#$E/##" | sort | uniq | head -25
  grep -E 'warning:' "$E/$f.log" | sed "s#$E/##" | sort | uniq | head -10
  [ $rc -eq 0 ] || status=1
done
exit $status
