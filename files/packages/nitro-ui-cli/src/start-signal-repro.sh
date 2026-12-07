#!/usr/bin/env bash
set -euo pipefail
mkdir -p "$EVIDENCE_DIR"
ROOT="$(pwd)"
LOG="$EVIDENCE_DIR/start-signal.log"
: > "$LOG"
cleanup() {
  set +e
  if [[ -n "${CLI_PID:-}" ]]; then kill -KILL "$CLI_PID" 2>/dev/null || true; fi
  pkill -f 'packages/nitro-ui-bundler/src/dev.ts' 2>/dev/null || true
}
trap cleanup EXIT

echo "starting cli" | tee -a "$LOG"
bun packages/nitro-ui-cli/src/cli.ts start --root apps/example </dev/null >>"$LOG" 2>&1 &
CLI_PID=$!
echo "cli_pid=$CLI_PID" | tee -a "$LOG"

for _ in $(seq 1 240); do
  if lsof -t -nP -iTCP:8081 -sTCP:LISTEN >/dev/null 2>&1; then
    break
  fi
  sleep 0.25
done

if ! lsof -t -nP -iTCP:8081 -sTCP:LISTEN >/dev/null 2>&1; then
  echo "port 8081 never started listening" | tee -a "$LOG"
  exit 2
fi

echo "before kill:" | tee -a "$LOG"
lsof -nP -iTCP:8081 -sTCP:LISTEN | tee -a "$LOG"

echo "sending SIGTERM to cli pid" | tee -a "$LOG"
kill -TERM "$CLI_PID"
CLI_EXIT=999
for _ in $(seq 1 120); do
  if ! kill -0 "$CLI_PID" 2>/dev/null; then
    wait "$CLI_PID"
    CLI_EXIT=$?
    break
  fi
  sleep 0.25
done

echo "cli_exit=$CLI_EXIT" | tee -a "$LOG"

sleep 2
if lsof -t -nP -iTCP:8081 -sTCP:LISTEN >/dev/null 2>&1; then
  echo "after kill: port still listening" | tee -a "$LOG"
  lsof -nP -iTCP:8081 -sTCP:LISTEN | tee -a "$LOG"
  exit 1
else
  echo "after kill: port released" | tee -a "$LOG"
  exit 0
fi
