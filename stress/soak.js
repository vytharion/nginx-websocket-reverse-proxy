// k6 soak script — opens 200 concurrent WebSocket sockets against nginx
// on :8080 and holds each one for 10 minutes. Each VU sends one ping
// every 90 seconds so the socket is deliberately idle between sends.
//
// Against the Step 2 config: 200 immediate 200-OK handshake failures.
// Against the Step 3 config: sockets connect fine but all 200 drop at
// roughly the 60-second mark (proxy_read_timeout default).
// Against the Step 4 config: 200/200 hold the full 10 minutes,
// average round-trip under 20 ms on localhost.
//
// Run with:
//     k6 run stress/soak.js
//
// Override target URL:
//     WS_URL=ws://myhost:8080/ws k6 run stress/soak.js

import ws from "k6/ws";
import { check } from "k6";

const WS_URL = __ENV.WS_URL || "ws://localhost:8080/ws";

export const options = {
    scenarios: {
        soak: {
            executor: "constant-vus",
            vus: 200,
            duration: "10m",
        },
    },
    thresholds: {
        ws_connecting: ["p(95)<500"],
        ws_msgs_received: ["count>1000"],
    },
};

export default function () {
    const res = ws.connect(WS_URL, {}, function (socket) {
        socket.on("open", function () {
            // one ping every 90s — deliberately > default 60s timeout
            socket.setInterval(function () {
                socket.send(JSON.stringify({ ts: Date.now() }));
            }, 90_000);
        });

        socket.on("message", function (msg) {
            check(msg, { "echo prefix": (m) => m.startsWith("echo:") || m.startsWith("welcome") });
        });

        socket.on("close", function () {
            // console.log("closed");
        });

        socket.setTimeout(function () {
            socket.close();
        }, 600_000); // 10 min
    });

    check(res, { "handshake 101": (r) => r && r.status === 101 });
}
