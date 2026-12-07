#!/usr/bin/env bash
set -euo pipefail

repo_root=$(cd "$(dirname "$0")/../../.." && pwd)
workdir=$(mktemp -d)
cleanup() {
  if [[ -n "${cli_pid:-}" ]]; then kill "$cli_pid" 2>/dev/null || true; fi
  if [[ -n "${cli_pgid:-}" ]]; then kill -TERM -- "-$cli_pgid" 2>/dev/null || true; fi
  rm -rf "$workdir"
}
trap cleanup EXIT

mkdir -p "$workdir/src" "$workdir/ios/NitroUI.xcodeproj"
cat > "$workdir/app.json" <<'JSON'
{"name":"SignalApp"}
JSON
printf 'export default null\n' > "$workdir/src/index.tsx"
: > "$workdir/ios/NitroUI.xcodeproj/project.pbxproj"

stdout_log="$EVIDENCE_DIR/start-signal.stdout.log"
stderr_log="$EVIDENCE_DIR/start-signal.stderr.log"
: > "$stdout_log"
: > "$stderr_log"

setsid bun "$repo_root/packages/nitro-ui-cli/src/cli.ts" start --root "$workdir" </dev/null >"$stdout_log" 2>"$stderr_log" &
cli_pid=$!
cli_pgid=$(ps -o pgid= -p "$cli_pid" | tr -d ' ')

deadline=$((SECONDS + 30))
while (( SECONDS < deadline )); do
  if python3 - <<'PY'
import socket
s=socket.socket()
s.settimeout(0.2)
try:
    s.connect(("127.0.0.1",8081))
    ok=True
except OSError:
    ok=False
s.close()
raise SystemExit(0 if ok else 1)
PY
  then
    break
  fi
  sleep 0.2
done

python3 - <<'PY'
import socket
s=socket.socket()
s.settimeout(0.2)
try:
    s.connect(("127.0.0.1",8081))
    ok=True
except OSError:
    ok=False
s.close()
raise SystemExit(0 if ok else 1)
PY

kill -TERM "$cli_pid"
wait "$cli_pid"
cli_status=$?
echo "$cli_status" > "$EVIDENCE_DIR/start-signal.cli-exit.txt"

sleep 2
if python3 - <<'PY'
import socket
s=socket.socket()
s.settimeout(0.2)
try:
    s.connect(("127.0.0.1",8081))
    ok=True
except OSError:
    ok=False
s.close()
raise SystemExit(0 if ok else 1)
PY
then
  echo 'PORT_OPEN' > "$EVIDENCE_DIR/start-signal.port.txt"
  lsof -nP -iTCP:8081 -sTCP:LISTEN > "$EVIDENCE_DIR/start-signal.lsof.txt" || true
  exit 1
else
  echo 'PORT_CLOSED' > "$EVIDENCE_DIR/start-signal.port.txt"
fi
