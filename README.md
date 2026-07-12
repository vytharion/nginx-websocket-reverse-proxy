# nginx-websocket-reverse-proxy

Companion repository for the article at https://devops.nicedx.com/nginx-websocket-reverse-proxy/.

A working example of running a WebSocket app behind nginx, going one commit at a time from the broken defaults to a config that survives long-lived connections, high concurrency, and slow-writer clients. Each commit leaves the tree in a runnable state, so you can `git checkout <sha>` at any lesson and see the exact behaviour described in the article.

## What this project demonstrates

1. Step 1 — a minimal Bun WebSocket echo server so we have a real upstream, not a fake one.
2. Step 2 — the "just point nginx at it" config that silently downgrades the handshake to plain HTTP and closes the socket after ~60 seconds.
3. Step 3 — the `proxy_set_header Upgrade` + `proxy_set_header Connection` pair that lets the WebSocket handshake through, and the `map $http_upgrade $connection_upgrade` idiom that makes it safe when a plain HTTP request lands on the same location.
4. Step 4 — `proxy_buffering off`, `proxy_read_timeout`, `proxy_send_timeout`, and `keepalive_timeout` tuned for a chat-style workload where the server is silent for minutes at a time.
5. Step 5 — a small k6 load script that opens 200 concurrent sockets and holds them for 10 minutes, so you can watch the "before" config die and the "after" config coast.

## Tech stack

- Bun 1.1+ (upstream WebSocket server, chosen because `Bun.serve` gives you a working WebSocket endpoint in 15 lines)
- nginx 1.25 (the reverse proxy under test)
- Docker Compose v2 (wire the two together)
- k6 0.50+ (load generator, only needed for Step 5)

## Prerequisites

- Docker + Docker Compose v2 — install from https://docs.docker.com/get-docker/
- Bun (only if you want to run the upstream outside Docker) — `curl -fsSL https://bun.sh/install | bash`
- k6 (only for Step 5) — `brew install k6` on macOS, or the Debian instructions at https://k6.io/docs/get-started/installation/

## Quick start

```bash
git clone https://github.com/vytharion/nginx-websocket-reverse-proxy.git
cd nginx-websocket-reverse-proxy
docker compose up --build
# in another shell:
npx wscat -c ws://localhost:8080/ws
```

Expected: `wscat` prints `Connected (press CTRL+C to quit)` and any line you type comes back prefixed with `echo:`. If you see `Error: Unexpected server response: 200` the upstream handshake got downgraded — that is the failure Step 2 documents.

## Commit walkthrough

Step through the lessons chronologically. Each commit leaves the tree runnable — `docker compose up --build` works at every commit past Step 1.

| Step | Commit | Description |
|---|---|---|
| 0 | [`62fc2b4`](https://github.com/vytharion/nginx-websocket-reverse-proxy/commit/62fc2b4) | init: project scaffold |
| 1 | [`71f2d1d`](https://github.com/vytharion/nginx-websocket-reverse-proxy/commit/71f2d1d) | step 1: Bun WebSocket echo server on :3000 |
| 2 | [`adf4d2b`](https://github.com/vytharion/nginx-websocket-reverse-proxy/commit/adf4d2b) | step 2: naive nginx proxy (Upgrade handshake fails) |
| 3 | [`91d9db7`](https://github.com/vytharion/nginx-websocket-reverse-proxy/commit/91d9db7) | step 3: proxy_set_header Upgrade + Connection via map |
| 4 | [`4eb7053`](https://github.com/vytharion/nginx-websocket-reverse-proxy/commit/4eb7053) | step 4: buffering off + read/send timeouts + keepalive pool |
| 5 | [`6ebf2d4`](https://github.com/vytharion/nginx-websocket-reverse-proxy/commit/6ebf2d4) | step 5: k6 soak — 200 sockets held 10 min |

To replay a specific step:

```bash
git checkout <step-sha>
docker compose up --build
```

## Repo layout

```
app/          — Bun WebSocket echo server (upstream)
nginx/        — nginx.conf reverse proxy config (evolves per step)
stress/       — k6 load-test script for Step 5
docker-compose.yml   — glues app + nginx together
```

## License

MIT.
