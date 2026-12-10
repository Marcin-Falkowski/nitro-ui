E="${EVIDENCE_DIR:-/tmp/evidence}"; mkdir -p "$E"
ls -l apps/example/src/performance/scenarios/imperativeScroll.tsx || { echo 'scenario not staged'; exit 2; }
grep -n "imperative-scroll" apps/example/src/performance/scenarios/suite.ts
grep -n "export.*waitFor\|waitFor" packages/nitro-ui-harness/src/index.ts | head -5
cd apps/example
bun run typecheck > "$E/typecheck.log" 2>&1; rc=$?
echo "typecheck exit=$rc"
grep -n "error TS" "$E/typecheck.log" | head -30
grep -n "imperativeScroll" "$E/typecheck.log" | head -10
exit $rc