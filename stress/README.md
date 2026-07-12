# stress/

Load-test the reverse proxy under a realistic chat-shaped workload.

## Prereq

Install k6 — `brew install k6` on macOS, or see https://k6.io/docs/get-started/installation/ for other platforms.

## Run

```bash
docker compose up --build -d
k6 run stress/soak.js
```

## Expected results by step

| Checkout | Handshake success | Sockets alive at 5 min | Sockets alive at 10 min |
|---|---|---|---|
| Step 2 (`adf4d2b`) | 0/200 | 0/200 | 0/200 |
| Step 3 (`91d9db7`) | 200/200 | 0/200 | 0/200 |
| Step 4 (`4eb7053`) | 200/200 | 200/200 | 200/200 |

Numbers above are from a MacBook Pro M2 running Docker Desktop 4.30; your absolute counts will vary but the relative pattern holds.
