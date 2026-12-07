mkdir -p "$EVIDENCE_DIR"
python - <<'PY'
from pathlib import Path
p = Path('apps/example/test-server/server.ts')
text = p.read_text()
old = "type SocketData = { path: string; params: URLSearchParams }\n"
new = "type SocketData = { path: string; params: URLSearchParams; selectedProtocol?: string }\n"
if old not in text:
    raise SystemExit('Did not find SocketData type')
text = text.replace(old, new, 1)
old = """    if (first === 'ws') {
      if (server.upgrade(request, { data: { path: path, params: url.searchParams } })) return undefined
      return new Response('Expected a WebSocket upgrade', { status: 400 })
    }
"""
new = """    if (first === 'ws') {
      const selectedProtocol = path === '/ws/select-subprotocol' ? (url.searchParams.get('protocol') ?? undefined) : undefined
      if (server.upgrade(request, { data: { path: path, params: url.searchParams, selectedProtocol: selectedProtocol } })) return undefined
      return new Response('Expected a WebSocket upgrade', { status: 400 })
    }
"""
if old not in text:
    raise SystemExit('Did not find ws upgrade block')
text = text.replace(old, new, 1)
old = """  websocket: {
    open(socket) {
      const delay = Number(socket.data.params.get('delay') ?? 200)
      if (socket.data.path === '/ws/close') {
        const code = Number(socket.data.params.get('code') ?? 1011)
        const reason = socket.data.params.get('reason') ?? 'server shutdown'
        setTimeout(() => socket.close(code, reason), delay)
      } else if (socket.data.path === '/ws/kill') {
        // Drops the connection without a close frame.
        setTimeout(() => socket.terminate(), delay)
      }
    },
"""
new = """  websocket: {
    open(socket) {
      const delay = Number(socket.data.params.get('delay') ?? 200)
      if (socket.data.path === '/ws/close') {
        const code = Number(socket.data.params.get('code') ?? 1011)
        const reason = socket.data.params.get('reason') ?? 'server shutdown'
        setTimeout(() => socket.close(code, reason), delay)
      } else if (socket.data.path === '/ws/kill') {
        // Drops the connection without a close frame.
        setTimeout(() => socket.terminate(), delay)
      }
    },
    publish(socket) {
      const selected = socket.data.selectedProtocol
      if (typeof selected === 'string' && selected.length > 0) return selected
      return undefined
    },
"""
if old not in text:
    raise SystemExit('Did not find websocket open handler block')
text = text.replace(old, new, 1)
p.write_text(text)
PY
bun run --cwd apps/example test:android -- --test-pattern websocket-subprotocols > "$EVIDENCE_DIR/android-subprotocols.log" 2>&1
code=$?
tail -n 120 "$EVIDENCE_DIR/android-subprotocols.log"
exit $code