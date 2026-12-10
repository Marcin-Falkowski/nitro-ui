#!/bin/bash
set -u
EV="${EVIDENCE_DIR:-/tmp/evidence}"
mkdir -p "$EV"
B="$EV/build"
mkdir -p "$B/src"
GEN="$B/src/NitroUIWidgetBundle.swift"
if ! bun pr-probe/gen.ts apps/widgets-example/widgets/Agenda.widget.tsx apps/widgets-example/widgets/Week.widget.tsx pr-probe/Scratch.widget.tsx > "$GEN" 2> "$EV/gen.stderr"; then
  echo 'GENERATION FAILED'; tail -20 "$EV/gen.stderr"; exit 2
fi
cat "$EV/gen.stderr"
cp "$GEN" "$EV/NitroUIWidgetBundle.swift"
echo "generated $(wc -l < "$GEN") lines"
SDK=$(xcrun --sdk iphonesimulator --show-sdk-path)
ARCH=$(uname -m)
xcrun swiftc --version 2>&1 | head -2
common=(-sdk "$SDK" -application-extension)
for stub in NitroWidgetsExtension NitroUIAppWidgets; do
  if ! xcrun swiftc "${common[@]}" -target "$ARCH-apple-ios16.0-simulator" -swift-version 5 -parse-as-library -I "$B" \
      -emit-module -module-name "$stub" -emit-module-path "$B/$stub.swiftmodule" "pr-probe/$stub.swift" > "$EV/stub-$stub.log" 2>&1; then
    echo "STUB $stub FAILED (harness)"; head -40 "$EV/stub-$stub.log"; exit 3
  fi
done
echo 'stubs built'
status=0
for cfg in "16.0 6" "17.0 6" "16.0 5"; do
  set -- $cfg
  log="$EV/typecheck-ios$1-swift$2.log"
  xcrun swiftc "${common[@]}" -target "$ARCH-apple-ios$1-simulator" -swift-version "$2" \
    -enable-upcoming-feature MemberImportVisibility -I "$B" -module-name NitroUIWidgets -typecheck "$GEN" > "$log" 2>&1
  rc=$?
  echo "=== typecheck iOS $1 Swift $2: exit $rc, errors $(grep -c 'error:' "$log"), warnings $(grep -c 'warning:' "$log")"
  grep -E 'error:|warning:' "$log" | sed "s#$B/src/##" | sort | uniq | head -15
  if [ "$1 $2" = "16.0 6" ] && [ $rc -ne 0 ]; then status=1; fi
done
exit $status
