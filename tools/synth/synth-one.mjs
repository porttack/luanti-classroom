// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Eric Brown
//
// One synthetic client, with a running commentary. For trying the client against a server.
//   node synth-one.mjs NAME [--port 30040] [--host 127.0.0.1] [--ws URL | --ws3 URL --dial 30000] [--media] [--seconds 40]
import { SynthClient } from "./synthclient.mjs";
const a = process.argv.slice(2), name = a[0];
const opt = (k, d) => { const i = a.indexOf("--" + k); return i < 0 ? d : (a[i + 1] ?? true); };
const secs = +opt("seconds", 40), ws3 = a.includes("--ws3"), viaWs = a.includes("--ws") || ws3;
const c = new SynthClient({
  name, password: "pw-" + name, host: opt("host", "127.0.0.1"), port: +opt("port", 30040),
  transport: ws3 ? "ws3" : viaWs ? "ws" : "udp", proxyUrl: opt("ws3") || opt("ws"), dialPort: +opt("dial", 30000),
  media: a.includes("--media"), walk: 30, log: (m) => console.log(`  [${name}] ${m}`),
});
const t0 = Date.now(), T = () => ((Date.now() - t0) / 1000).toFixed(1).padStart(5) + "s";
c.on("ready", () => console.log(`${T()} sent CLIENT_READY`));
c.on("moved", (p) => console.log(`${T()} server moved us to ${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)}`));
c.on("close", (why) => { console.log(`${T()} closed: ${why}`); report(); process.exit(0); });
const report = () => {
  console.log("state:", c.state, "error:", c.error || "-", "denied:", c.denied || "-");
  console.log("packets rx/tx:", c.stats.rx, c.stats.tx, " bytes rx/tx:", c.stats.rxBytes, c.stats.txBytes, " resends:", c.stats.resends, " blocks:", c.stats.blocks, " media bytes:", c.stats.mediaBytes);
  const t = c.t, d = (x) => (x ? ((x - t.start) / 1000).toFixed(2) + "s" : "-");
  console.log("timeline: hello", d(t.hello), "accept", d(t.accept), "ready", d(t.ready), "first block", d(t.firstBlock));
  console.log("by command:", Object.entries(c.stats.byCmd).sort((x, y) => y[1].bytes - x[1].bytes).slice(0, 8).map(([k, v]) => `${k}x${v.n}`).join(" "));
};
await c.connect().catch((e) => { console.log("connect failed:", e.message); process.exit(1); });
setTimeout(() => c.chat("/spot"), 12000);
setTimeout(() => c.chat("/hub"), 26000);
setTimeout(() => { console.log(`${T()} done`); report(); c.close("test over"); }, secs * 1000);
