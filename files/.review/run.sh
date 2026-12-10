#!/bin/bash
set -u
E="${EVIDENCE_DIR:-.review/evidence}"
mkdir -p "$E" .review/out .review/mod
xcodebuild -version | head -2
bun .review/gen.ts .review/out > "$E/gen.log" 2>&1 || { echo GEN_FAILED; tail -30 "$E/gen.log"; exit 2; }
cat "$E/gen.log"
cp .review/out/*.swift "$E/"
SDK=$(xcrun --sdk iphonesimulator --show-sdk-path)
ARCH=$(uname -m); [ "$ARCH" = arm64 ] || ARCH=x86_64
T="$ARCH-apple-ios16.0-simulator"
echo "target $T"
if ! xcrun swiftc -emit-module -parse-as-library -module-name NitroUIAppWidgets -sdk "$SDK" -target "$T" -emit-module-path .review/mod/NitroUIAppWidgets.swiftmodule .review/Stub.swift > "$E/stub.log" 2>&1; then
  echo STUB_FAILED; grep -E 'error:' "$E/stub.log" | head -20; exit 2
fi
fail=0
for f in plain intents; do
  for v in 5 6; do
    log="$E/$f-swift$v.log"
    if xcrun swiftc -typecheck -parse-as-library -swift-version $v -sdk "$SDK" -target "$T" -I .review/mod .review/out/$f.swift > "$log" 2>&1; then
      echo "PASS $f swift$v ($(grep -c 'warning:' "$log") warnings)"
    else
      echo "FAIL $f swift$v"
      grep -E 'error:' "$log" | head -15
      fail=1
    fi
  done
done
exit $fail
