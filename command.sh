mkdir -p "$EVIDENCE_DIR"
python - <<'PY'
from pathlib import Path
p = Path('apps/example/test-server/server.ts')
text = p.read_text()
needle = "      if (request.url.endsWith('/ws/echo')) {\n        server.upgrade(request)\n        return undefined\n      }\n"
insert = "      if (request.url.includes('/ws/select-subprotocol')) {\n        const url = new URL(request.url)\n        const selected = url.searchParams.get('protocol')\n        server.upgrade(request, {\n          data: { selectedProtocol: selected ?? '' },\n        })\n        return undefined\n      }\n"
if needle not in text:
    raise SystemExit('Did not find websocket route insertion point in test server')
text = text.replace(needle, needle + insert)
needle2 = "  websocket: {\n    message(socket, message) {\n      socket.send(message)\n    },\n  },\n"
replace2 = "  websocket: {\n    open(socket) {\n      const selected = socket.data && typeof socket.data === 'object' ? socket.data.selectedProtocol : ''\n      if (typeof selected === 'string' && selected.length > 0) socket.subscribe(selected)\n    },\n    message(socket, message) {\n      socket.send(message)\n    },\n  },\n"
if needle2 not in text:
    raise SystemExit('Did not find websocket handler block in test server')
text = text.replace(needle2, replace2)
p.write_text(text)
PY
bun run --cwd apps/example test:android -- --test-pattern websocket-subprotocols > "$EVIDENCE_DIR/android-subprotocols.log" 2>&1
code=$?
tail -n 120 "$EVIDENCE_DIR/android-subprotocols.log"
exit $code