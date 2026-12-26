// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Eric Brown
//
// Many synthetic clients against one server, with the server's and the runner's CPU sampled.
//   node loadsynth.mjs --server-log PATH --first 11 --count 30 [--stagger 300] [--hold 30] [--active 45]
//                      [--media] [--ws ws://127.0.0.1:7777/ --dial 30000] [--port 30040] [--out result.json]
// Each client registers a NEW account named SyNNN, so use a different --first for every run,
// and put the names on the server's roster first.
import { SynthClient } from "./synthclient.mjs";
import { execSync } from "node:child_process";
import fs from "node:fs";
const a = process.argv.slice(2);
const opt = (k, d) => { const i = a.indexOf("--" + k); return i < 0 ? d : (a[i + 1] ?? true); };
const first = +opt("first", 11), count = +opt("count", 10), stagger = +opt("stagger", 300), hold = +opt("hold", 30) * 1000, active = +opt("active", 45) * 1000;
const media = a.includes("--media"), viaWs = a.includes("--ws"), port = +opt("port", 30040), LOG = opt("server-log"), out = opt("out");
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const t0 = Date.now(), T = () => ((Date.now() - t0) / 1000).toFixed(0).padStart(4) + "s";
const sh = (c) => { try { return execSync(c, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { return ""; } };
const serverPid = sh(`pgrep -f "port ${port}" | head -1`), proxyPid = sh(`pgrep -f "lwproxy --config" | head -1`), myPid = process.pid;
const cpuRss = (pid) => { const o = sh(`ps -o %cpu=,rss= -p ${pid}`).split(/\s+/).filter(Boolean); return o.length ? [+o[0], +o[1] / 1024] : [0, 0]; };

const samples = [];
const sampler = setInterval(() => {
  const [sc, sm] = cpuRss(serverPid), [pc, pm] = proxyPid ? cpuRss(proxyPid) : [0, 0], [rc, rm] = cpuRss(myPid);
  const load = +sh("uptime").replace(/.*load averages?: /, "").split(/[ ,]+/)[0] || 0;
  const rxBps = clients.reduce((s, c) => s + c.stats.rxBytes, 0);
  samples.push({ t: (Date.now() - t0) / 1000, sc, sm, pc, pm, rc, rm, load, rxBytes: rxBps, up: clients.filter(c => c.state === "playing").length });
}, 2000);

// how late the runner's own event loop is: if this is large, the clients are slow to answer the server
let loopLagMax = 0, loopLagSum = 0, loopLagN = 0, lastTick = Date.now();
setInterval(() => { const now = Date.now(), late = now - lastTick - 50; lastTick = now; if (late > loopLagMax) loopLagMax = late; loopLagSum += Math.max(0, late); loopLagN++; }, 50);
const clients = [];
console.log(`${T()} ${count} clients Sy${String(first).padStart(3, "0")}..Sy${String(first + count - 1).padStart(3, "0")}  stagger ${stagger}ms  media=${media}  transport=${viaWs ? "proxy" : "udp"}  server pid ${serverPid}`);
let closedEarly = 0;
for (let i = 0; i < count; i++) {
  const name = "Sy" + String(first + i).padStart(3, "0");
  const c = new SynthClient({ name, password: "pw-" + name, port, media, walk: 0, transport: viaWs ? "ws" : "udp", proxyUrl: opt("ws"), dialPort: +opt("dial", 30000) });
  c.on("close", (why) => { if (!["test over", "done"].includes(why)) { closedEarly++; console.log(`${T()} ${name} closed early: ${why}`); } });
  clients.push(c);
  c.connect().catch((e) => { c.fail("connect: " + e.message); });
  if (stagger) await sleep(stagger);
}
// wait for everyone to be ready
const deadline = Date.now() + 240000;
while (Date.now() < deadline && clients.some(c => !["playing", "closed"].includes(c.state))) await sleep(500);
const ready = clients.filter(c => c.state === "playing");
console.log(`${T()} ${ready.length}/${count} in the game. Standing in the hub for ${hold / 1000}s`);
await sleep(hold);
let activeFrom = 0, traces = [], spotOK = 0;
if (active > 0) {
console.log(`${T()} active: /spot, then wandering for ${active / 1000}s`);
activeFrom = (Date.now() - t0) / 1000;
// trace what the first two clients receive after they send /spot
traces = ready.slice(0, 2).map(c => ({ c, rows: [], spotAt: 0 }));
for (const tr of traces) { const orig = tr.c.onPayload.bind(tr.c); tr.c.onPayload = (p) => { if (tr.spotAt && Date.now() - tr.spotAt < 4000 && p.length >= 2) tr.rows.push(`+${Date.now() - tr.spotAt}ms cmd 0x${p.readUInt16BE(0).toString(16)} ${p.length}b`); orig(p); }; }
// /spot first. A client wanders only once the server has moved it, so it cannot walk into a portal gate by accident.
for (const c of ready) { setTimeout(() => { c.spotSentAt = Date.now(); c.chat("/spot"); const tr = traces.find(x => x.c === c); if (tr) tr.spotAt = Date.now();
  const check = setInterval(() => { if (c.movedAt > c.spotSentAt) { c.spotOK = true; c.walk = 25; clearInterval(check); } }, 250); setTimeout(() => clearInterval(check), 30000); }, Math.random() * 5000); }
await sleep(active);
} // active > 0
spotOK = ready.filter(c => (c.moves || 0) >= 4).length; // 3 moves at join, the 4th is /spot
console.log(`${T()} /hub and finish`);
for (const c of ready) { c.walk = 0; c.chat("/hub"); }
await sleep(5000);
clearInterval(sampler);

// ---------------------------------------------------------------- results
const serverLog = LOG ? fs.readFileSync(LOG, "utf8") : "";
const lag = serverLog.split("\n").filter(l => /DIAG LOAD/.test(l)).map(l => ({ p: +/players=(\d+)/.exec(l)[1], lag: +/lag=([\d.]+)/.exec(l)[1] }));
const max = (k, from = 0) => Math.max(0, ...samples.filter(s => s.t >= from).map(s => s[k]));
const avg = (k, from = 0, to = 1e9) => { const x = samples.filter(s => s.t >= from && s.t < to); return x.reduce((s, r) => s + r[k], 0) / Math.max(1, x.length); };
const ts = (k) => ready.map(c => (c.t[k] - c.t.start) / 1000).filter(x => x > 0).sort((p, q) => p - q);
const pct = (arr, p) => (arr.length ? arr[Math.min(arr.length - 1, Math.floor(p * arr.length))] : NaN);
const readyT = ts("ready"), blockT = ts("firstBlock");
const totalRx = clients.reduce((s, c) => s + c.stats.rxBytes, 0), totalTx = clients.reduce((s, c) => s + c.stats.txBytes, 0);
const resends = clients.reduce((s, c) => s + c.stats.resends, 0), blocks = clients.reduce((s, c) => s + c.stats.blocks, 0);
const stillUp = clients.filter(c => c.state === "playing").length;
const holdFrom = readyT.length ? Math.max(...ready.map(c => (c.t.ready - t0) / 1000)) : 0;
const chatCount = {}; for (const c of ready) for (const m of c.chatLog || []) chatCount[m.slice(0, 90)] = (chatCount[m.slice(0, 90)] || 0) + 1;
console.log("chat messages received, by text:"); for (const [m, n] of Object.entries(chatCount).sort((x, y) => y[1] - x[1]).slice(0, 8)) console.log(`  ${String(n).padStart(4)} x ${m}`);
const mv = {}; for (const c of ready) { const n = c.stats.byCmd["0x34"]?.n || 0; mv[n] = (mv[n] || 0) + 1; }
const held0 = ready.filter(c => c.ch[0].held.size > 0).length, held2 = ready.filter(c => c.ch[2].held.size > 0).length;
for (const tr of traces) console.log(`trace ${tr.c.name} after /spot (${tr.rows.length} payloads): ` + tr.rows.filter(r => / cmd 0x(34|5d|2f) /.test(r)).slice(0, 8).join(" | "));
for (const ch of [0, 1, 2]) { const t = ready.reduce((x, c) => { const r = c.rel[ch]; for (const k of Object.keys(r)) x[k] = k === "ahead" ? Math.max(x[k] || 0, r[k]) : (x[k] || 0) + r[k]; return x; }, {}); console.log(`reliable channel ${ch}: received ${t.recv}, delivered in order ${t.delivered}, repeats ${t.dup}, arrived early/held ${t.held} (furthest ahead ${t.ahead})`); }
const many = ready.filter(c => (c.moves || 0) > 8).slice(0, 2);
for (const c of many) { const L = c.moveLog || []; console.log(`${c.name} had ${c.moves} server moves; positions (ms since start, x y z): ` + [...L.slice(2, 6), ...L.slice(-4)].map(r => `${r[0]}ms ${r[1]},${r[2]},${r[3]} ${r[4]}`).join(" | ")); }
console.log("\n===== RESULT =====");
console.log(`diagnostics: MOVE_PLAYER packets received per client ${JSON.stringify(mv)} (5 expected: 3 at join, /spot, /hub); clients with reliable packets stuck behind a missing one: channel 0 ${held0}, channel 2 ${held2}`);
console.log(`clients ${count}: in the game ${ready.length}, still connected at the end ${stillUp}, closed early ${closedEarly}`);
console.log(`time to CLIENT_READY: median ${pct(readyT, .5).toFixed(1)}s  p95 ${pct(readyT, .95).toFixed(1)}s  max ${pct(readyT, 1).toFixed(1)}s   first map block after: median ${pct(blockT, .5).toFixed(1)}s max ${pct(blockT, 1).toFixed(1)}s`);
console.log(`/spot took them to the creative floor: ${spotOK}/${ready.length}`);
console.log(`server CPU: avg ${avg("sc").toFixed(0)}%  max ${max("sc").toFixed(0)}%   RSS max ${max("sm").toFixed(0)} MB    during the hub hold: avg ${avg("sc", holdFrom, holdFrom + hold / 1000).toFixed(0)}%   during active: avg ${avg("sc", activeFrom, activeFrom + active / 1000).toFixed(0)}%`);
console.log(`server lag (its own report): max ${Math.max(0, ...lag.map(l => l.lag)).toFixed(2)}s   avg with >=${Math.max(1, Math.floor(count / 2))} players ${(lag.filter(l => l.p >= count / 2).reduce((s, l) => s + l.lag, 0) / Math.max(1, lag.filter(l => l.p >= count / 2).length)).toFixed(3)}s`);
console.log(`proxy: CPU avg ${avg("pc").toFixed(1)}% max ${max("pc").toFixed(1)}%  RSS max ${max("pm").toFixed(0)} MB`);
console.log(`runner event loop lateness: avg ${(loopLagSum / Math.max(1, loopLagN)).toFixed(1)} ms, worst ${loopLagMax} ms (small means the clients answer promptly)`);
console.log(`this runner: CPU avg ${avg("rc").toFixed(0)}% max ${max("rc").toFixed(0)}%  RSS max ${max("rm").toFixed(0)} MB   machine load avg max ${max("load").toFixed(1)}`);
console.log(`traffic: server->clients ${(totalRx / 1048576).toFixed(0)} MB, clients->server ${(totalTx / 1048576).toFixed(1)} MB, map blocks ${blocks}, reliable resends ${resends}`);
if (out) fs.writeFileSync(out, JSON.stringify({ count, media, samples, lag, readyT, blockT, totalRx, totalTx, resends, blocks, stillUp }));
for (const c of clients) c.close("done");
await sleep(1500); // let the disconnect packets go out
process.exit(0);
