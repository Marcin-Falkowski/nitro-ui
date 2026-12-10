const server = Bun.serve({
  port: 8787,
  hostname: '127.0.0.1',
  idleTimeout: 0,
  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === '/longpoll') {
      await Bun.sleep(70_000);
      return new Response('done:' + req.method);
    }
    if (url.pathname === '/redirect') {
      return new Response(null, { status: 302, headers: { Location: '/longpoll' } });
    }
    if (url.pathname === '/stream') {
      const enc = new TextEncoder();
      const stream = new ReadableStream({
        async start(c) {
          c.enqueue(enc.encode('first;'));
          await Bun.sleep(70_000);
          c.enqueue(enc.encode('second'));
          c.close();
        },
      });
      return new Response(stream, { headers: { 'Content-Type': 'text/plain' } });
    }
    return new Response('ok');
  },
});
console.log('listening', server.port);
