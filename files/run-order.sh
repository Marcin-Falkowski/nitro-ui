#!/usr/bin/env bash
set +e
cd packages/bundler || exit 2
bun test test/runtimeOrder.test.ts > "$EVIDENCE_DIR/order.log" 2>&1
rc=$?
echo "order_exit=$rc"
grep -E 'ORDER |\(pass\)|\(fail\)|Expected|Received|error:|^ *[0-9]+ (pass|fail)' "$EVIDENCE_DIR/order.log" | head -20
exit $rc
