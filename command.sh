mkdir -p "$EVIDENCE_DIR"
python - <<'PY'
from pathlib import Path
p = Path('apps/example/test-server/server.ts')
text = p.read_text()
old = """    if (first === 'ws') {\n      if (server.upgrade(request, { data: { path: path, params: url.searchParams } })) return undefined\n      return new Response('Expected a WebSocket upgrade', { status: 400 })\n    }\n"""
new = """    if (first === 'ws') {\n      const selectedProtocol = path == '/ws/select-subprotocol' ? (url.searchParams.get('protocol') ?? undefined) : undefined\n      if (server.upgrade(request, { data: { path: path, params: url.searchParams, selectedProtocol: selectedProtocol } })) return undefined\n      return new Response('Expected a WebSocket upgrade', { status: 400 })\n    }\n"""
if old not in text:
    raise SystemExit('Did not find ws upgrade block in test server')
text = text.replace(old, new, 1)
old2 = """    open(socket) {\n      const delay = Number(socket.data.params.get('delay') ?? 200)\n      if (socket.data.path === '/ws/close') {\n        const code = Number(socket.data.params.get('code') ?? 1011)\n        const reason = socket.data.params.get('reason') ?? 'server shutdown'\n        setTimeout(() => socket.close(code, reason), delay)\n      } else if (socket.data.path === '/ws/kill') {\n        // Drops the connection without a close frame.\n        setTimeout(() => socket.terminate(), delay)\n      }\n    },\n"""
new2 = """    open(socket) {\n      const delay = Number(socket.data.params.get('delay') ?? 200)\n      if (socket.data.path === '/ws/close') {\n        const code = Number(socket.data.params.get('code') ?? 1011)\n        const reason = socket.data.params.get('reason') ?? 'server shutdown'\n        setTimeout(() => socket.close(code, reason), delay)\n      } else if (socket.data.path === '/ws/kill') {\n        // Drops the connection without a close frame.\n        setTimeout(() => socket.terminate(), delay)\n      }\n    },\n    publish(socket) {\n      const selected = socket.data.selectedProtocol\n      if (typeof selected === 'string' && selected.length > 0) return selected\n      return undefined\n    },\n"""
if old2 not in text:
    raise SystemExit('Did not find websocket open handler block in test server')
text = text.replace(old2, new2, 1)
p.write_text(text)
PY
bun run --cwd apps/example test:android -- --test-pattern websocket-subprotocols > "$EVIDENCE_DIR/android-subprotocols.log" 2>&1
code=$?
tail -n 120 "$EVIDENCE_DIR/android-subprotocols.log"
exit $code