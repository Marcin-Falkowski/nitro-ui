mkdir -p "$EVIDENCE_DIR"; d=$(mktemp -d); src=packages/nitro-ui-widgets/extension/NitroWidgetConfiguration.swift
awk '/^\/\/\/ Returns the operation.s result/{p=1} /^\/\/\/ Placeholders JavaScript rendered/{p=0} p' "$src" > "$d/extracted.swift"
if ! grep -q 'func withDeadline' "$d/extracted.swift"; then echo "withDeadline not present in this revision"; exit 2; fi
cp "$d/extracted.swift" "$EVIDENCE_DIR/extracted.swift"
cat packages/nitro-ui-widgets/test/deadline/Harness.swift "$d/extracted.swift" > "$d/fixture.swift"
if ! swiftc -swift-version 5 -parse-as-library -o "$d/fixture" "$d/fixture.swift" > "$EVIDENCE_DIR/swiftc.log" 2>&1; then echo "compile failed"; grep -m 20 'error:' "$EVIDENCE_DIR/swiftc.log"; exit 3; fi
swiftc -swift-version 6 -typecheck -parse-as-library "$d/fixture.swift" > "$EVIDENCE_DIR/swiftc6.log" 2>&1; echo "swift6 typecheck exit=$? (diagnostic only; errors: $(grep -c 'error:' "$EVIDENCE_DIR/swiftc6.log"))"
"$d/fixture" > "$EVIDENCE_DIR/run.log" 2>&1; rc=$?; cat "$EVIDENCE_DIR/run.log" | tail -30; echo "exit=$rc"; exit $rc