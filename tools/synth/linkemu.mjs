// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Eric Brown
//
// A link emulator for the stretch between a student's device and the proxy. It is a plain TCP forwarder:
// a client connects to it, it connects on to the proxy, and it shapes the proxy-to-client direction.
//
//   node linkemu.mjs --listen 7790 --target 127.0.0.1:7777 --kbps 3000 --delay 20 --mode fair
//                    [--stall-ms 400 --stall-per-mb 0.5] [--queue-kb 2048]
//
//   --kbps N          bandwidth cap for each player, shared by all that player's connections (0 = none)
//   --delay MS        one-way delay added to everything sent to the client
//   --mode fifo|fair  how a player's connections share the cap. fifo: oldest queued data first, like one
//                     shared queue at a router. fair: take turns, like a router that queues each flow separately
//   --stall-ms MS --stall-per-mb X
//                     a model of packet loss. On average X times per megabyte sent, the connection that
//                     carried the data freezes for MS milliseconds, as a TCP connection does while it recovers
//                     a lost packet. Other connections of the same player are not held up.
//   --queue-kb N      data queued for one connection before the emulator stops reading from the proxy, so
//                     that the proxy's own queue starts to grow (default 2048)
//
// A player's connections are recognised by "?s=TOKEN" in the WebSocket request line, which the
// synthetic client adds. A connection without one is treated as a player of its own.
//
// This is a model, not a network. TCP loss and recovery are represented by stalls; real Wi-Fi also varies
// in rate and delay. It is for comparing designs under the same conditions, not for predicting a school.

import net from "node:net";

const a = process.argv.slice(2);
const opt = (k, d) => { const i = a.indexOf("--" + k); return i < 0 ? d : a[i + 1]; };
const LISTEN = +opt("listen", 7790);
const [THOST, TPORT] = opt("target", "127.0.0.1:7777").split(":");
const KBPS = +opt("kbps", 0), DELAY = +opt("delay", 0), MODE = opt("mode", "fair");
const STALL_MS = +opt("stall-ms", 0), STALL_PER_MB = +opt("stall-per-mb", 0), CAP = +opt("queue-kb", 2048) * 1024;
const TICK = 5, MTU = 1400;

const sessions = new Map();
const stats = { sent: 0, stalls: 0, conns: 0 };

function sessionFor(key) {
  let s = sessions.get(key);
  if (!s) { s = { key, conns: new Set(), tokens: 0, last: Date.now(), rr: 0 }; sessions.set(key, s); }
  return s;
}

net.createServer((c) => {
  let head = Buffer.alloc(0);
  const onData = (d) => {
    head = Buffer.concat([head, d]);
    if (head.indexOf("\r\n\r\n") < 0) return;
    c.off("data", onData); c.pause();
    const line = head.subarray(0, head.indexOf("\r\n")).toString();
    const m = /[?&]s=([0-9A-Za-z]+)/.exec(line);
    const s = sessionFor(m ? m[1] : "anon-" + Math.random());
    const u = net.connect(+TPORT, THOST, () => { u.write(head); c.on("data", (x) => u.write(x)); c.resume(); });
    const conn = { c, u, s, q: [], qbytes: 0, stalledUntil: 0, paused: false, closed: false };
    s.conns.add(conn); stats.conns++;
    u.on("data", (buf) => {
      conn.q.push({ buf, at: Date.now() }); conn.qbytes += buf.length;
      if (conn.qbytes > CAP && !conn.paused) { u.pause(); conn.paused = true; }
    });
    const done = () => { if (conn.closed) return; conn.closed = true; s.conns.delete(conn); if (!s.conns.size) sessions.delete(s.key); c.destroy(); u.destroy(); };
    c.on("close", done); u.on("close", done); c.on("error", done); u.on("error", done);
  };
  c.on("data", onData);
}).listen(LISTEN, "127.0.0.1", () => console.log(`link emulator on 127.0.0.1:${LISTEN} -> ${THOST}:${TPORT}  kbps=${KBPS || "unlimited"} delay=${DELAY}ms mode=${MODE} stall=${STALL_MS}ms x${STALL_PER_MB}/MB`));

setInterval(() => {
  const now = Date.now();
  for (const s of sessions.values()) {
    const dt = (now - s.last) / 1000; s.last = now;
    if (KBPS > 0) s.tokens = Math.min(s.tokens + KBPS * 125 * dt, KBPS * 125 * 0.05 + MTU); else s.tokens = Infinity;
    for (;;) {
      const eligible = [...s.conns].filter((x) => x.q.length && x.stalledUntil <= now);
      if (!eligible.length || s.tokens < 1) break;
      const conn = MODE === "fifo"
        ? eligible.reduce((p, x) => (x.q[0].at < p.q[0].at ? x : p))
        : eligible[(s.rr++) % eligible.length];
      const entry = conn.q[0];
      const size = Math.min(entry.buf.length, MTU, Math.floor(s.tokens));
      const piece = entry.buf.subarray(0, size);
      entry.buf = entry.buf.subarray(size); if (!entry.buf.length) conn.q.shift();
      conn.qbytes -= size; s.tokens -= size; stats.sent += size;
      if (DELAY > 0) setTimeout(() => { if (!conn.closed) conn.c.write(piece); }, DELAY); else conn.c.write(piece);
      if (STALL_PER_MB > 0 && Math.random() < (size / 1048576) * STALL_PER_MB) { conn.stalledUntil = now + STALL_MS; stats.stalls++; }
      if (conn.paused && conn.qbytes < CAP / 2) { conn.u.resume(); conn.paused = false; }
    }
  }
}, TICK);

setInterval(() => console.log(`[linkemu] players ${sessions.size}, connections ${[...sessions.values()].reduce((n, s) => n + s.conns.size, 0)}, sent ${(stats.sent / 1048576).toFixed(1)} MB, stalls ${stats.stalls}`), 15000).unref();
