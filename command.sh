mkdir -p "$EVIDENCE_DIR"
python - <<'PY'
from pathlib import Path
p = Path('apps/example/test-server/server.ts')
text = p.read_text()
text = text.replace(
    'type SocketData = { path: string; params: URLSearchParams }\n',
    'type SocketData = { path: string; params: URLSearchParams; selectedProtocol?: string }\n',
    1,
)
text = text.replace(
    """    if (first === 'ws') {\n      if (server.upgrade(request, { data: { path: path, params: url.searchParams } })) return undefined\n      return new Response('Expected a WebSocket upgrade', { status: 400 })\n    }\n""",
    """    if (first === 'ws') {\n      const selectedProtocol = path === '/ws/select-subprotocol' ? (url.searchParams.get('protocol') ?? undefined) : undefined\n      if (server.upgrade(request, { data: { path: path, params: url.searchParams, selectedProtocol: selectedProtocol } })) return undefined\n      return new Response('Expected a WebSocket upgrade', { status: 400 })\n    }\n""",
    1,
)
text = text.replace(
    """    open(socket) {\n      const delay = Number(socket.data.params.get('delay') ?? 200)\n      if (socket.data.path === '/ws/close') {\n        const code = Number(socket.data.params.get('code') ?? 1011)\n        const reason = socket.data.params.get('reason') ?? 'server shutdown'\n        setTimeout(() => socket.close(code, reason), delay)\n      } else if (socket.data.path === '/ws/kill') {\n        // Drops the connection without a close frame.\n        setTimeout(() => socket.terminate(), delay)\n      }\n    },\n""",
    """    open(socket) {\n      const delay = Number(socket.data.params.get('delay') ?? 200)\n      if (socket.data.path === '/ws/close') {\n        const code = Number(socket.data.params.get('code') ?? 1011)\n        const reason = socket.data.params.get('reason') ?? 'server shutdown'\n        setTimeout(() => socket.close(code, reason), delay)\n      } else if (socket.data.path === '/ws/kill') {\n        // Drops the connection without a close frame.\n        setTimeout(() => socket.terminate(), delay)\n      }\n    },\n    publish(socket) {\n      const selected = socket.data.selectedProtocol\n      if (typeof selected === 'string' && selected.length > 0) return selected\n      return undefined\n    },\n""",
    1,
)
p.write_text(text)
PY
set -o pipefail
bun run --cwd apps/example test:android -- websocket-subprotocols 2>&1 | tee "$EVIDENCE_DIR/android-subprotocols.log"
exit ${PIPESTATUS[0]}