#!/bin/bash
set -u
E="${EVIDENCE_DIR:-/tmp/evidence}"
mkdir -p "$E/gen" "$E/mods"
bun .review/gen.ts "$E/gen/example.swift" apps/widgets-example widgets > "$E/gen-example.log" 2>&1; g1=$?
bun .review/gen.ts "$E/gen/scratch.swift" .review/scratch widgets > "$E/gen-scratch.log" 2>&1; g2=$?
echo "GEN exit example=$g1 scratch=$g2"; tail -n 5 "$E/gen-example.log" "$E/gen-scratch.log"
if [ $g1 -ne 0 ] || [ $g2 -ne 0 ]; then echo 'HARNESS: generator failed'; exit 2; fi
xcodebuild -version | head -1
SDK=$(xcrun --sdk iphonesimulator --show-sdk-path)
T="$(uname -m)-apple-ios16.0-simulator"
echo "SDK=$SDK TARGET=$T"
xcrun swiftc -sdk "$SDK" -target "$T" -swift-version 5 -parse-as-library -module-name NitroUIAppWidgets -emit-module -emit-module-path "$E/mods/NitroUIAppWidgets.swiftmodule" .review/Stubs.swift > "$E/stubs.log" 2>&1; s=$?
echo "STUBS exit=$s"; head -n 30 "$E/stubs.log"
if [ $s -ne 0 ]; then echo 'HARNESS: stub module failed'; exit 2; fi
fail=0
for f in example scratch; do
  for v in 5 6; do
    xcrun swiftc -sdk "$SDK" -target "$T" -swift-version $v -parse-as-library -module-name NitroUIWidgets -I "$E/mods" -c "$E/gen/$f.swift" -o "$E/$f-$v.o" > "$E/compile-$f-swift$v.log" 2>&1; c=$?
    echo "COMPILE $f swift$v exit=$c errors=$(grep -c 'error:' "$E/compile-$f-swift$v.log")"
    grep -m 12 'error:' "$E/compile-$f-swift$v.log"
    if [ $v -eq 5 ] && [ $c -ne 0 ]; then fail=1; fi
  done
done
echo '--- generated scratch (head) ---'; head -n 60 "$E/gen/scratch.swift"
exit $fail
