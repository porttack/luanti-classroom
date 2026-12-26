// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Eric Brown
//
// A synthetic Luanti client for load testing a server. It speaks the real network protocol
// over UDP (or through the lwproxy bridge over a WebSocket), registers a new account, goes
// through the join sequence, acknowledges map blocks, sends its position and chat commands,
// and draws nothing. One Node process can run a hundred of them.
//
// Written from the engine source (src/network/mtp/internal.h, networkprotocol.h,
// clientpackethandler.cpp, util/srp.cpp, util/auth.cpp), and checked against a 5.15 server.
//
// What it is not: it does not decode map blocks, run the game, or log in to an existing
// account (that needs the full SRP-6a exchange). Use a fresh player name for each run.

import dgram from "node:dgram";
import crypto from "node:crypto";
import { EventEmitter } from "node:events";
import fs from "node:fs";
import zlib from "node:zlib";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PROTOCOL_ID = 0x4f457403;
const SEQNUM_INITIAL = 65500;
const PEER_ID_SERVER = 1;

// packet types and control types (mtp/internal.h)
const T_CONTROL = 0, T_ORIGINAL = 1, T_SPLIT = 2, T_RELIABLE = 3;
const C_ACK = 0, C_SET_PEER_ID = 1, C_PING = 2, C_DISCO = 3;

// commands the server sends (networkprotocol.h)
const TOCLIENT = {
  HELLO: 0x02, AUTH_ACCEPT: 0x03, ACCESS_DENIED: 0x0a, BLOCKDATA: 0x20, MOVE_PLAYER: 0x34,
  ANNOUNCE_MEDIA: 0x3c, NODEDEF: 0x3a, ITEMDEF: 0x3d, MEDIA: 0x38, MOVE_PLAYER_REL: 0x5d,
  CHAT_MESSAGE: 0x2f,
};
// commands we send, with the channel and reliability the real client uses (clientopcodes.cpp)
const TOSERVER = {
  INIT: [0x02, 1, false], INIT2: [0x11, 1, true], PLAYERPOS: [0x23, 0, false],
  GOTBLOCKS: [0x24, 2, true], CHAT_MESSAGE: [0x32, 0, true], REQUEST_MEDIA: [0x40, 1, true],
  CLIENT_READY: [0x43, 1, true], FIRST_SRP: [0x50, 1, true],
};
const AUTH_FIRST_SRP = 1 << 2, AUTH_SRP = 1 << 1;

// ---------------------------------------------------------------- SRP (new accounts only)
// The 2048-bit group is the RFC 5054 one, g = 2. x = H(salt | H(lowercase(name) ":" password)),
// verifier = g^x mod N, with SHA-256 (util/srp.cpp calculate_x, util/auth.cpp gen_srp_v).
const N_HEX = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "srp_n2048.hex"), "utf8").trim();
const N = BigInt("0x" + N_HEX), G = 2n;
function modPow(b, e, m) { let r = 1n; b %= m; while (e > 0n) { if (e & 1n) r = (r * b) % m; e >>= 1n; b = (b * b) % m; } return r; }
const sha256 = (...parts) => crypto.createHash("sha256").update(Buffer.concat(parts.map(p => Buffer.from(p)))).digest();
function bigToBytes(n) { let h = n.toString(16); if (h.length % 2) h = "0" + h; return Buffer.from(h, "hex"); }
export function srpVerifier(name, password, salt = crypto.randomBytes(16)) {
  const inner = sha256(name.toLowerCase(), ":", password);
  const x = BigInt("0x" + sha256(salt, inner).toString("hex"));
  return { salt, verifier: bigToBytes(modPow(G, x, N)) };
}

// ---------------------------------------------------------------- packet helpers
const u16 = (v) => { const b = Buffer.alloc(2); b.writeUInt16BE(v); return b; };
const str16 = (s) => { const d = Buffer.isBuffer(s) ? s : Buffer.from(s, "utf8"); return Buffer.concat([u16(d.length), d]); };
const DENIED = ["wrong password", "unexpected data", "singleplayer", "wrong protocol version", "bad characters in the name",
  "wrong name", "too many users", "empty password not allowed", "already connected", "server error", "custom message", "server shutting down", "server crashed"];
function describeDenied(d) {
  // u8 reason, then a string (u16 length) with the custom message, then u8 reconnect
  const reason = d[0]; let msg = "";
  if (d.length >= 3) { const n = d.readUInt16BE(1); msg = d.subarray(3, 3 + n).toString("utf8"); }
  return `${DENIED[reason] ?? "reason " + reason}${msg ? ": " + msg : ""} [${d.toString("hex")}]`;
}
const seqHigher = (a, base) => (a > base ? a - base <= 32767 : base - a > 32767);

export class SynthClient extends EventEmitter {
  /**
   * opts: name, password, host, port, transport ("udp" or "ws"), proxyUrl, dialPort,
   *       media (download announced media), walk (nodes from the spawn to wander), log
   */
  constructor(opts) {
    super();
    Object.assign(this, { host: "127.0.0.1", port: 30000, transport: "udp", media: false, walk: 0, log: () => {} }, opts);
    this.peerId = 0;
    this.ch = [0, 1, 2].map(() => ({ nextSeq: SEQNUM_INITIAL, pending: new Map(), expect: SEQNUM_INITIAL, held: new Map() }));
    this.splits = new Map();
    this.rel = [0, 1, 2].map(() => ({ recv: 0, delivered: 0, dup: 0, held: 0, ahead: 0 }));
    this.state = "new"; // new, init, auth, loading, ready, playing, closed
    this.haveDefs = new Set(); this.sentReady = false;
    this.pos = { x: 0, y: 0, z: 0 }; this.origin = null; this.yaw = 0;
    this.gotBlocks = []; this.stats = { rx: 0, tx: 0, rxBytes: 0, txBytes: 0, resends: 0, blocks: 0, mediaBytes: 0, byCmd: {} };
    this.t = { start: Date.now(), hello: null, accept: null, ready: null, firstBlock: null };
    this.mediaWanted = 0; this.mediaBunches = 0; this.mediaGot = 0;
    this.denied = null;
  }

  // ------------------------------------------------------------ transport
  async connect() {
    if (this.transport === "udp") {
      this.sock = dgram.createSocket("udp4");
      this.sock.on("message", (m) => this.onDatagram(m));
      this.sock.on("error", (e) => this.fail("udp error: " + e.message));
      await new Promise((res, rej) => { this.sock.once("error", rej); this.sock.connect(this.port, this.host, res); });
      this.rawSend = (buf) => { try { this.sock.send(buf); } catch {} };
    } else if (this.transport === "ws3") {
      // through lwproxy with three WebSockets, one for each Luanti channel, joined into one player by a token.
      // Each datagram goes out on the connection for its channel (the byte at offset 6 of the header).
      this.token = crypto.randomBytes(12).toString("hex");
      const url = this.proxyUrl + (this.proxyUrl.includes("?") ? "&" : "?") + "s=" + this.token; // lets a link emulator tell the three apart
      this.wss = await Promise.all([0, 1, 2].map(async (ch) => {
        const ws = new WebSocket(url); ws.binaryType = "arraybuffer";
        await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error("websocket error")); });
        await new Promise((res, rej) => { ws.onmessage = (e) => (e.data === "DIALCH OK" ? res() : rej(new Error("DIALCH: " + e.data))); ws.send(`DIALCH ${this.dialPort} ${this.token} ${ch}`); });
        ws.onmessage = (e) => { if (typeof e.data !== "string") this.onDatagram(Buffer.from(e.data)); };
        ws.onclose = () => this.close(`websocket ${ch} closed`);
        return ws;
      }));
      this.rawSend = (buf) => { try { this.wss[buf.length > 6 && buf[6] < 3 ? buf[6] : 0].send(buf); } catch {} };
    } else {
      // through lwproxy: a WebSocket, then DIAL <port>, after which every binary message is a datagram
      this.ws = new WebSocket(this.proxyUrl + (this.proxyUrl.includes("?") ? "&" : "?") + "s=" + crypto.randomBytes(12).toString("hex"));
      this.ws.binaryType = "arraybuffer";
      await new Promise((res, rej) => { this.ws.onopen = res; this.ws.onerror = () => rej(new Error("websocket error")); });
      await new Promise((res, rej) => {
        this.ws.onmessage = (e) => (e.data === "DIAL OK" ? res() : rej(new Error("DIAL: " + e.data)));
        this.ws.send(`DIAL ${this.dialPort}`);
      });
      this.ws.onmessage = (e) => { if (typeof e.data !== "string") this.onDatagram(Buffer.from(e.data)); };
      this.ws.onclose = () => this.close("websocket closed");
      this.rawSend = (buf) => { try { this.ws.send(buf); } catch {} };
    }
    this.timer = setInterval(() => this.tick(), 100);
    this.state = "init";
    this.sendInit();
    this.initTimer = setInterval(() => { if (this.state === "init") this.sendInit(); }, 1500);
  }

  close(why = "closed") {
    if (this.state === "closed") return;
    const wasUp = this.peerId !== 0;
    this.state = "closed"; this.closeReason = why;
    clearInterval(this.timer); clearInterval(this.initTimer); clearInterval(this.pingTimer);
    // tell the server we are leaving, as a real client does, so it does not keep us as a ghost until it times out
    if (wasUp && why !== "server disconnected us") { try { this.rawSend(Buffer.concat([this.hdr(0), Buffer.from([T_CONTROL, C_DISCO])])); } catch {} }
    setTimeout(() => { try { this.sock?.close(); } catch {} try { this.ws?.close(); } catch {} try { for (const w of this.wss || []) w.close(); } catch {} }, 300);
    this.emit("close", why);
  }
  fail(why) { this.error = why; this.close(why); }

  // ------------------------------------------------------------ sending
  hdr(channel) { const b = Buffer.alloc(7); b.writeUInt32BE(PROTOCOL_ID); b.writeUInt16BE(this.peerId, 4); b.writeUInt8(channel, 6); return b; }
  put(buf) { this.stats.tx++; this.stats.txBytes += buf.length; this.rawSend(buf); }
  sendCmd([cmd, channel, reliable], data = Buffer.alloc(0)) {
    const payload = Buffer.concat([u16(cmd), data]);
    if (!reliable) return this.put(Buffer.concat([this.hdr(channel), Buffer.from([T_ORIGINAL]), payload]));
    const c = this.ch[channel], seq = c.nextSeq; c.nextSeq = (c.nextSeq + 1) & 0xffff;
    const pkt = Buffer.concat([this.hdr(channel), Buffer.from([T_RELIABLE]), u16(seq), Buffer.from([T_ORIGINAL]), payload]);
    c.pending.set(seq, { pkt, at: Date.now(), tries: 1 });
    this.put(pkt);
  }
  sendAck(channel, seq) { this.put(Buffer.concat([this.hdr(channel), Buffer.from([T_CONTROL, C_ACK]), u16(seq)])); }

  sendInit() {
    const d = Buffer.alloc(1 + 2 + 2 + 2); d.writeUInt8(29, 0); d.writeUInt16BE(0, 1); d.writeUInt16BE(37, 3); d.writeUInt16BE(54, 5); // same range as the 5.18 engine: min 37, latest 54
    this.sendCmd(TOSERVER.INIT, Buffer.concat([d, str16(this.name)]));
  }

  // ------------------------------------------------------------ receiving
  onDatagram(buf) {
    this.stats.rx++; this.stats.rxBytes += buf.length;
    if (buf.length < 8 || buf.readUInt32BE(0) !== PROTOCOL_ID) return;
    const channel = buf.readUInt8(6);
    (this.stats.rxByChannel ||= [0, 0, 0])[channel < 3 ? channel : 0] += buf.length;
    this.onType(channel, buf.readUInt8(7), buf.subarray(8));
  }
  onType(channel, type, body) {
    if (type === T_CONTROL) {
      const ct = body[0];
      if (ct === C_ACK) this.ch[channel].pending.delete(body.readUInt16BE(1));
      else if (ct === C_SET_PEER_ID) { this.peerId = body.readUInt16BE(1); this.log(`peer id ${this.peerId}`); }
      else if (ct === C_DISCO) this.close("server disconnected us");
    } else if (type === T_ORIGINAL) {
      this.onPayload(body);
    } else if (type === T_SPLIT) {
      this.onSplit(channel, body);
    } else if (type === T_RELIABLE) {
      const seq = body.readUInt16BE(0), inner = body.subarray(2), c = this.ch[channel], r = this.rel[channel];
      this.sendAck(channel, seq); r.recv++;
      if (seq === c.expect) {
        r.delivered++;
        this.onType(channel, inner[0], inner.subarray(1));
        c.expect = (c.expect + 1) & 0xffff;
        while (c.held.has(c.expect)) { const h = c.held.get(c.expect); c.held.delete(c.expect); this.onType(channel, h[0], h.subarray(1)); c.expect = (c.expect + 1) & 0xffff; }
      } else if (seqHigher(seq, c.expect)) {
        r.held++; r.ahead = Math.max(r.ahead, (seq - c.expect) & 0xffff);
        c.held.set(seq, inner);
      } else { r.dup++; } // else: a repeat of something already delivered. The ack above is all it needs.
    }
  }
  onSplit(channel, body) {
    const seq = body.readUInt16BE(0), count = body.readUInt16BE(2), num = body.readUInt16BE(4), key = channel + ":" + seq;
    let s = this.splits.get(key);
    if (!s) { s = { count, chunks: new Array(count), got: 0, at: Date.now() }; this.splits.set(key, s); }
    if (!s.chunks[num]) { s.chunks[num] = body.subarray(6); s.got++; }
    if (s.got === s.count) { this.splits.delete(key); this.onPayload(Buffer.concat(s.chunks)); }
  }

  onPayload(p) {
    if (p.length < 2) return;
    const cmd = p.readUInt16BE(0), d = p.subarray(2);
    const k = "0x" + cmd.toString(16); const e = (this.stats.byCmd[k] ||= { n: 0, bytes: 0 }); e.n++; e.bytes += p.length;
    switch (cmd) {
      case TOCLIENT.HELLO: return this.onHello(d);
      case TOCLIENT.AUTH_ACCEPT: return this.onAuthAccept(d);
      case TOCLIENT.ACCESS_DENIED: this.denied = describeDenied(d); return this.fail("access denied: " + this.denied);
      case TOCLIENT.NODEDEF: case TOCLIENT.ITEMDEF: this.haveDefs.add(cmd); return this.maybeReady();
      case TOCLIENT.ANNOUNCE_MEDIA: this.haveDefs.add(cmd); this.onAnnounceMedia(d); return this.maybeReady();
      case TOCLIENT.CHAT_MESSAGE: return this.onChat(d);
      case TOCLIENT.MEDIA: return this.onMedia(d);
      case TOCLIENT.BLOCKDATA: return this.onBlock(d);
      case TOCLIENT.MOVE_PLAYER: return this.onMove(d, false);
      case TOCLIENT.MOVE_PLAYER_REL: return this.onMove(d, true);
    }
  }

  onHello(d) {
    this.t.hello = Date.now();
    this.protoVer = d.readUInt16BE(1 + 2);
    const authMechs = d.readUInt32BE(1 + 2 + 2);
    this.log(`hello, auth mechanisms ${authMechs}`);
    if (authMechs & AUTH_FIRST_SRP) {
      const { salt, verifier } = srpVerifier(this.name, this.password);
      this.sendCmd(TOSERVER.FIRST_SRP, Buffer.concat([str16(salt), str16(verifier), Buffer.from([this.password ? 0 : 1])]));
      this.state = "auth";
    } else if (authMechs & AUTH_SRP) {
      this.fail("account already exists (this client can only create new accounts): use a fresh name");
    } else this.fail("no usable authentication mechanism (" + authMechs + ")");
  }
  onAuthAccept(d) {
    this.t.accept = Date.now();
    this.setBS(d.readFloatBE(0), d.readFloatBE(4), d.readFloatBE(8)); this.origin = { ...this.pos };
    this.interval = Math.max(0.05, d.readFloatBE(8 + 4 + 8) || 0.1);
    this.sendCmd(TOSERVER.INIT2, str16("en"));
    this.state = "loading";
  }
  maybeReady() {
    if (this.sentReady || this.state !== "loading") return;
    if (!(this.haveDefs.has(TOCLIENT.NODEDEF) && this.haveDefs.has(TOCLIENT.ITEMDEF) && this.haveDefs.has(TOCLIENT.ANNOUNCE_MEDIA))) return;
    if (this.media && this.mediaWanted > 0 && this.mediaGot < this.mediaWanted) return; // wait for the downloads
    this.sentReady = true; this.t.ready = Date.now();
    const ver = "5.15.0-synthetic";
    this.sendCmd(TOSERVER.CLIENT_READY, Buffer.concat([Buffer.from([5, 15, 0, 0]), str16(ver), u16(4)]));
    this.state = "playing"; this.emit("ready");
  }
  onAnnounceMedia(d) {
    if (!this.media) return;
    const names = [];
    if (this.protoVer >= 48) {
      // a zstd-compressed table of names (u32 count, u16 lengths, then the characters), then the raw hashes
      const clen = d.readUInt32BE(0), raw = zlib.zstdDecompressSync(d.subarray(4, 4 + clen));
      const n = raw.readUInt32BE(0); let o = 4 + 2 * n;
      for (let i = 0; i < n; i++) { const len = raw.readUInt16BE(4 + 2 * i); names.push(raw.subarray(o, o + len)); o += len; }
    } else {
      let o = 0; const count = d.readUInt16BE(o); o += 2;
      for (let i = 0; i < count; i++) { const n = d.readUInt16BE(o); names.push(d.subarray(o + 2, o + 2 + n)); o += 2 + n; const h = d.readUInt16BE(o); o += 2 + h; }
    }
    this.mediaWanted = names.length; this.mediaGot = 0; this.log(`server announced ${names.length} media files`);
    // request them all, as a client with an empty cache does, in requests small enough for one packet
    let batch = [], size = 0;
    const flush = () => { if (batch.length) this.sendCmd(TOSERVER.REQUEST_MEDIA, Buffer.concat([u16(batch.length), ...batch.map(x => str16(x))])); batch = []; size = 0; };
    for (const nm of names) { if (size + nm.length + 2 > 380) flush(); batch.push(nm); size += nm.length + 2; }
    flush();
  }
  onMedia(d) {
    // u16 number of bunches, u16 this bunch, u32 number of files, then the files
    this.stats.mediaBytes += d.length;
    this.mediaGot += d.readUInt32BE(4);
    if (this.media) this.maybeReady();
  }
  onChat(d) {
    // u8 version, u8 type, then the sender and the message as wide strings (u16 length, then 16-bit characters)
    try {
      let o = 2; const rd = () => { const n = d.readUInt16BE(o); o += 2; let t = ""; for (let i = 0; i < n; i++) { t += String.fromCharCode(d.readUInt16BE(o)); o += 2; } return t; };
      const sender = rd(), text = rd();
      const clean = text.replace(/\u001b(\([^)]*\)|.)/g, "");
      if (this.pingAt && clean.startsWith("# Server:")) { (this.rtts ||= []).push(Date.now() - this.pingAt); (this.rttSince ||= []).push(this.pingAt - this.pingStart); this.pingAt = 0; }
      (this.chatLog ||= []).push((sender ? sender + ": " : "") + clean);
    } catch {}
  }
  onBlock(d) {
    this.stats.blocks++; if (!this.t.firstBlock) this.t.firstBlock = Date.now();
    this.gotBlocks.push(d.subarray(0, 6)); // the block position, echoed back in GOTBLOCKS
  }
  setBS(x, y, z) { this.pos = { x: x / 10, y: y / 10, z: z / 10 }; }
  onMove(d, rel) {
    const x = d.readFloatBE(0), y = d.readFloatBE(4), z = d.readFloatBE(8);
    if (rel) { this.pos.x += x / 10; this.pos.y += y / 10; this.pos.z += z / 10; }
    else this.setBS(x, y, z);
    this.origin = { ...this.pos };
    this.movedAt = Date.now(); this.moves = (this.moves || 0) + 1;
    (this.moveLog ||= []).length < 400 && this.moveLog.push([Date.now() - this.t.start, +this.pos.x.toFixed(1), +this.pos.y.toFixed(1), +this.pos.z.toFixed(1), rel ? "rel" : "abs"]);
    this.emit("moved", this.pos);
  }

  // ------------------------------------------------------------ things a player does
  chat(text) {
    const w = Buffer.alloc(2 + text.length * 2); w.writeUInt16BE(text.length, 0);
    for (let i = 0; i < text.length; i++) w.writeUInt16BE(text.charCodeAt(i), 2 + i * 2);
    this.sendCmd(TOSERVER.CHAT_MESSAGE, w);
  }
  /** A latency probe: ask the server for its status (a small reply on channel 0) every intervalMs and time the answer. */
  startPing(intervalMs = 1000) {
    this.pingStart = Date.now();
    this.pingTimer = setInterval(() => {
      if (this.state !== "playing") return;
      if (this.pingAt && Date.now() - this.pingAt < 20000) return; // still waiting for the last answer
      if (this.pingAt) { (this.rttLost = (this.rttLost || 0) + 1); }
      this.pingAt = Date.now(); this.chat("/status");
    }, intervalMs);
  }
  sendPos(moving) {
    const s32 = (v) => { const b = Buffer.alloc(4); b.writeInt32BE(Math.round(v)); return b; };
    const f32 = (v) => { const b = Buffer.alloc(4); b.writeFloatBE(v); return b; };
    const bs = (n) => n * 10 * 100; // nodes -> position*100 in BS units
    const speed = moving ? this.speed : { x: 0, y: 0, z: 0 };
    const d = Buffer.concat([
      s32(bs(this.pos.x)), s32(bs(this.pos.y)), s32(bs(this.pos.z)),
      s32(bs(speed.x)), s32(bs(speed.y)), s32(bs(speed.z)),
      s32(0), s32(this.yaw * 100), Buffer.from([0, 0, 0, moving ? 1 : 0]),
      Buffer.from([Math.min(255, Math.round(1.0 * 80)), 12, 0]), f32(moving ? 1 : 0), f32(0),
    ]);
    this.sendCmd(TOSERVER.PLAYERPOS, d);
  }

  // ------------------------------------------------------------ the 100 ms clock
  tick() {
    const now = Date.now(), tickN = (this.ticks = (this.ticks || 0) + 1);
    // resend reliable packets that were never acknowledged
    for (const c of this.ch) for (const [seq, p] of c.pending) if (now - p.at > 700) {
      if (p.tries >= 12) { this.fail("a reliable packet was never acknowledged"); return; }
      p.tries++; p.at = now; this.stats.resends++; this.put(p.pkt);
    }
    for (const [k, s] of this.splits) if (now - s.at > 30000) this.splits.delete(k);
    // acknowledge map blocks, at most 255 per packet
    while (this.gotBlocks.length) {
      const batch = this.gotBlocks.splice(0, 255);
      this.sendCmd(TOSERVER.GOTBLOCKS, Buffer.concat([Buffer.from([batch.length]), ...batch]));
    }
    // position: wander near where the server last put us
    if (this.state === "playing") {
      if (this.walk > 0 && this.origin) {
        if (tickN % 30 === 1) { this.yaw = Math.random() * 360; this.dir = Math.random() < 0.8; }
        if (this.dir) {
          const a = this.yaw * Math.PI / 180, v = 4; // 4 nodes per second
          const nx = this.pos.x + Math.sin(-a) * v * 0.1, nz = this.pos.z + Math.cos(a) * v * 0.1;
          if (Math.abs(nx - this.origin.x) < this.walk && Math.abs(nz - this.origin.z) < this.walk) { this.pos.x = nx; this.pos.z = nz; }
          this.speed = { x: Math.sin(-a) * v, y: 0, z: Math.cos(a) * v };
        }
        if (tickN % 1 === 0) this.sendPos(this.dir);
      } else if (tickN % 3 === 0) this.sendPos(false);
    }
  }
}
