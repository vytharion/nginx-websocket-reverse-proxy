// Minimal WebSocket echo server. Every message the client sends comes back
// prefixed with "echo:" so it is obvious we round-tripped through the proxy
// and not a local cached response.
//
// Also serves GET /health as plain HTTP so nginx (and any load balancer)
// has something cheap to poll.

const PORT = Number(process.env.PORT ?? 3000);

const server = Bun.serve<{ clientId: string }>({
  port: PORT,
  fetch(req, server) {
    const url = new URL(req.url);

    if (url.pathname === "/health") {
      return new Response("ok", { status: 200 });
    }

    if (url.pathname === "/ws") {
      // Bun's built-in handshake — if it succeeds the connection is
      // upgraded, if it fails we fall through and return 400.
      const upgraded = server.upgrade(req, {
        data: { clientId: crypto.randomUUID() },
      });
      if (upgraded) return;
      return new Response("upgrade required", { status: 426 });
    }

    return new Response("not found", { status: 404 });
  },

  websocket: {
    idleTimeout: 300, // 5 min — deliberately longer than a naive proxy default
    open(ws) {
      console.log(`open ${ws.data.clientId}`);
      ws.send(`welcome ${ws.data.clientId}`);
    },
    message(ws, msg) {
      const text = typeof msg === "string" ? msg : msg.toString();
      ws.send(`echo: ${text}`);
    },
    close(ws, code, reason) {
      console.log(`close ${ws.data.clientId} code=${code} reason=${reason}`);
    },
  },
});

console.log(`ws echo server listening on :${server.port}`);
