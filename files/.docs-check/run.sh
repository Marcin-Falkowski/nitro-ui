#!/usr/bin/env bash
# Harness: type-check docs sample fixtures with the example app's widgets tsconfig.
EV="${EVIDENCE_DIR:-/tmp/evidence}"
mkdir -p "$EV"
ROOT="$(pwd)"
TSC="$ROOT/node_modules/.bin/tsc"
echo "step=start root=$ROOT"
ls -la "$TSC" 2>&1 | head -2
ls apps/example/widgets/__docs_check__ 2>&1
cd apps/example || { echo 'cd failed'; exit 2; }
echo 'step=tsc-run'
timeout 900 "$TSC" --noEmit -p widgets > "$EV/tsc-widgets.log" 2>&1
TSC_EXIT=$?
echo "tsc_exit=$TSC_EXIT"
wc -l "$EV/tsc-widgets.log"
TOTAL=$(grep -c 'error TS' "$EV/tsc-widgets.log" || true)
DOCS=$(grep 'error TS' "$EV/tsc-widgets.log" | grep -c '__docs_check__' || true)
SENT=$(grep 'error TS' "$EV/tsc-widgets.log" | grep -c 'sentinel.ts' || true)
echo "total_errors=$TOTAL docs_fixture_errors=$DOCS sentinel_errors=$SENT"
echo '--- errors in docs fixtures (non-sentinel) ---'
grep -A4 '__docs_check__' "$EV/tsc-widgets.log" | grep -v 'sentinel' | head -150
echo '--- errors outside fixtures ---'
grep 'error TS' "$EV/tsc-widgets.log" | grep -v '__docs_check__' | head -15
if [ "$DOCS" -eq 0 ]; then echo '--- raw log head (no fixture match) ---'; head -40 "$EV/tsc-widgets.log"; fi
if [ "$SENT" -lt 1 ]; then echo 'RESULT=HARNESS_INVALID (sentinel not reported)'; exit 3; fi
NONSENT=$((DOCS - SENT))
if [ "$NONSENT" -gt 0 ]; then echo "RESULT=DOC_SAMPLES_FAIL non_sentinel_errors=$NONSENT"; exit 1; fi
echo 'RESULT=DOC_SAMPLES_OK'
exit 0
