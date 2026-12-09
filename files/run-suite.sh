#!/usr/bin/env bash
set +e
cd packages/bundler || exit 2
bun test > "$EVIDENCE_DIR/suite.log" 2>&1
rc=$?
echo "suite_exit=$rc"
grep -E '^\(fail\)' "$EVIDENCE_DIR/suite.log" | sed -E 's/ \[[0-9.]+m?s\]$//' | sort > "$EVIDENCE_DIR/fails.txt"
echo "FAILED_TESTS:"; cat "$EVIDENCE_DIR/fails.txt" | head -30
grep -E '^ *[0-9]+ (pass|fail)$|^Ran ' "$EVIDENCE_DIR/suite.log"
exit $rc
