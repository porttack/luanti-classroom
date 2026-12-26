#!/usr/bin/env node
// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Eric Brown
//
// Read the Luanti server log and the lwproxy log from a class period and print a table, one row per
// minute, with a note on anything that looks wrong.
//
//   node summarize.mjs --server ~/luanti-hub/server.log --proxy proxy.log [--from 10:05 --to 10:55]
//
// The server log has TELEMETRY lines (written by the classroom mod) and the proxy log has STATS and LINK
// lines (written by the proxy, every 30 seconds and when a student's connection closes). See
// telemetry.md for what each number means. Neither log holds a student's name.

import fs from "node:fs";

const a = process.argv.slice(2);
const opt = (k, d) => { const i = a.indexOf("--" + k); return i < 0 ? d : a[i + 1]; };
const serverLog = opt("server"), proxyLog = opt("proxy");
if (!serverLog && !proxyLog) { console.error("usage: node summarize.mjs --server SERVER.LOG --proxy PROXY.LOG [--from HH:MM --to HH:MM]"); process.exit(1); }

function lines(path, tag) {
  if (!path) return [];
  const out = [];
  for (const line of fs.readFileSync(path, "utf8").split("\n")) {
    const i = line.indexOf(tag + " {");
    if (i < 0) continue;
    try { out.push(JSON.parse(line.slice(i + tag.length + 1))); } catch { /* a cut-off line */ }
  }
  return out;
}

const server = lines(serverLog, "TELEMETRY");
const stats = lines(proxyLog, "STATS");
const links = lines(proxyLog, "LINK");

const hhmm = (t) => { const d = new Date(t * 1000); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); };
const from = opt("from", "00:00"), to = opt("to", "23:59");
const inRange = (t) => hhmm(t) >= from && hhmm(t) <= to;

const rows = new Map();
const row = (t) => { const k = hhmm(t); if (!rows.has(k)) rows.set(k, { t: k }); return rows.get(k); };
const max = (x, y) => (x === undefined ? y : Math.max(x, y));
for (const s of server.filter(s => inRange(s.t))) {
  const r = row(s.t);
  r.players = max(r.players, s.players); r.lag = max(r.lag, s.lag_max); r.stepAvg = max(r.stepAvg, s.step_avg_ms);
  r.stepMax = max(r.stepMax, s.step_max_ms); r.lua = max(r.lua, s.lua_mb);
}
for (const s of stats.filter(s => inRange(s.t))) {
  const r = row(s.t);
  r.links = max(r.links, s.links); r.mb = (r.mb || 0) + s.to_browser_kb / 1024; r.dups = (r.dups || 0) + s.dups;
  r.held = (r.held || 0) + s.acks_held; r.drop = (r.drop || 0) + s.unreliable_dropped;
  r.q = max(r.q, s.queue_peak_kb); r.rtt50 = max(r.rtt50, s.rtt_avg_ms.p50); r.rtt90 = max(r.rtt90, s.rtt_avg_ms.p90); r.rttMax = max(r.rttMax, s.rtt_avg_ms.max);
}

const cols = [["time", "t"], ["players", "players"], ["links", "links"], ["lag s", "lag"], ["step avg ms", "stepAvg"], ["step max ms", "stepMax"], ["Lua MB", "lua"],
  ["MB out", "mb"], ["dup", "dups"], ["held", "held"], ["dropped", "drop"], ["queue KB", "q"], ["rtt p50", "rtt50"], ["rtt p90", "rtt90"], ["rtt max", "rttMax"]];
const fmt = (v) => (v === undefined ? "." : typeof v === "number" ? (Number.isInteger(v) ? String(v) : v.toFixed(v < 10 ? 2 : 0)) : v);
const sorted = [...rows.values()].sort((x, y) => (x.t < y.t ? -1 : 1));
console.log(cols.map(c => c[0].padStart(c[0] === "time" ? 5 : 8)).join(" "));
for (const r of sorted) console.log(cols.map(c => fmt(r[c[1]]).padStart(c[0] === "time" ? 5 : 8)).join(" "));

console.log("");
const notes = [];
// Only minutes with students online: the server is always slow while the world loads.
const worst = (f) => sorted.filter(r => r.players > 0).reduce((b, r) => (r[f] !== undefined && (b === undefined || r[f] > b[f]) ? r : b), undefined);
const wl = worst("lag"); if (wl && wl.lag > 0.4) notes.push(`The server lagged up to ${wl.lag.toFixed(2)} s at ${wl.t} with ${wl.players} players. Look at the server (CPU, mobs, the /mobs command) before the network.`);
const ws = worst("stepAvg"); if (ws && ws.stepAvg > 120) notes.push(`Server steps averaged ${ws.stepAvg} ms at ${ws.t} (the target is 90 ms). The server is behind.`);
const wr = worst("rtt90"); if (wr && wr.rtt90 > 500) notes.push(`The slowest tenth of students had a round trip over ${wr.rtt90} ms at ${wr.t}. If the queue (KB) was also high, their connection is the limit, not the server.`);
const wq = worst("q"); if (wq && wq.q > 128) notes.push(`The proxy's queue for one student reached ${wq.q} KB at ${wq.t}: a connection could not keep up with what the server sent.`);
const wd = worst("dups"); if (wd && wd.dups > 1000) notes.push(`${wd.dups} repeated packets were dropped at ${wd.t}. The server was resending to a slow link.`);
if (links.length) {
  const slow = links.filter(l => l.rtt_avg_ms > 300).sort((x, y) => y.rtt_avg_ms - x.rtt_avg_ms).slice(0, 5);
  console.log(`${links.length} connections closed. ` + (slow.length ? "Slowest by average round trip (address, ms, minutes connected):" : "None averaged over 300 ms."));
  for (const l of slow) console.log(`  ${l.ip}  ${l.rtt_avg_ms} ms  ${Math.round(l.secs / 60)} min  queue peak ${l.queue_peak_kb} KB`);
  const gone = links.filter(l => l.secs < 60).length;
  if (gone > 2) notes.push(`${gone} connections lasted under a minute. Students may be reloading the page or losing the network.`);
}
console.log(notes.length ? "\nWorth a look:\n" + notes.map(n => "  - " + n).join("\n") : "\nNothing stands out.");
