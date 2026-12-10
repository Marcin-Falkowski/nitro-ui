set -u
mkdir -p "$EVIDENCE_DIR/gen" "$EVIDENCE_DIR/logs" .ftest/mod
xcrun swiftc --version 2>&1 | head -2
bun .ftest/gen.ts "$EVIDENCE_DIR/gen"
SDK=$(xcrun --sdk iphonesimulator --show-sdk-path)
TARGET=arm64-apple-ios16.0-simulator
xcrun swiftc -emit-module -parse-as-library -module-name NitroUIAppWidgets -swift-version 5 -sdk "$SDK" -target "$TARGET" .ftest/stub/NitroUIAppWidgets.swift -emit-module-path .ftest/mod/NitroUIAppWidgets.swiftmodule > "$EVIDENCE_DIR/logs/stub.log" 2>&1
echo "STUB exit=$?"; grep -m5 'error:' "$EVIDENCE_DIR/logs/stub.log"
for v in 6 5; do
  for f in example agenda scratch edge; do
    [ -f "$EVIDENCE_DIR/gen/$f.swift" ] || { echo "SKIP $f (not generated)"; continue; }
    log="$EVIDENCE_DIR/logs/$f-swift$v.log"
    xcrun swiftc -typecheck -parse-as-library -module-name NitroUIWidgets -swift-version $v -enable-upcoming-feature MemberImportVisibility -sdk "$SDK" -target "$TARGET" -I .ftest/mod "$EVIDENCE_DIR/gen/$f.swift" > "$log" 2>&1
    code=$?
    echo "RESULT $f swift$v exit=$code errors=$(grep -c 'error:' "$log")"
    grep 'error:' "$log" | sed "s#$EVIDENCE_DIR/gen/##" | head -6
  done
done
echo '--- example.swift entry point ---'
sed -n '1,30p' "$EVIDENCE_DIR/gen/example.swift"