#!/bin/bash
set -u
E=${EVIDENCE_DIR:-/tmp/evidence}
mkdir -p "$E" .review/out/mod
SDK=$(xcrun --sdk iphonesimulator --show-sdk-path)
TARGET=arm64-apple-ios16.0-simulator
xcodebuild -version | head -2
xcrun swiftc -version 2>&1 | head -1
bun .review/gen.ts .review/out/Example.swift apps/widgets-example/widgets/Agenda.widget.tsx apps/widgets-example/widgets/Week.widget.tsx || { echo GEN_EXAMPLE_FAILED; exit 2; }
bun .review/gen.ts .review/out/Scratch.swift .review/widgets/Scratch.widget.tsx || { echo GEN_SCRATCH_FAILED; exit 2; }
cp .review/out/*.swift "$E/"
xcrun swiftc -emit-module -parse-as-library -module-name NitroUIAppWidgets -swift-version 5 -application-extension \
  -sdk "$SDK" -target $TARGET .review/stub/NitroUIAppWidgets.swift \
  -emit-module-path .review/out/mod/NitroUIAppWidgets.swiftmodule > "$E/stub.log" 2>&1 || { echo STUB_FAILED; tail -30 "$E/stub.log"; exit 2; }
echo STUB_OK
status=0
for f in Example Scratch; do
  xcrun swiftc -typecheck -parse-as-library -module-name NitroUIWidgets -swift-version 6 \
    -enable-upcoming-feature MemberImportVisibility -application-extension \
    -sdk "$SDK" -target $TARGET -I .review/out/mod .review/out/$f.swift > "$E/$f.typecheck.log" 2>&1
  rc=$?
  echo "$f typecheck exit=$rc errors=$(grep -c 'error:' "$E/$f.typecheck.log") warnings=$(grep -c 'warning:' "$E/$f.typecheck.log")"
  grep -E 'error:' "$E/$f.typecheck.log" | sed 's#.*/\.review/#.review/#' | head -20
  [ $rc -ne 0 ] && status=1
done
echo "--- Example.swift head ---"
head -40 .review/out/Example.swift
exit $status
