#!/usr/bin/env node
// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Eric Brown
//
// The teacher dashboard. It serves one narrow page and a small API on its own port, and talks to the
// server through two files in <world>/dashboard/ (see mod/classroom/dashboard.lua). It does not
// touch the game connection, so it works with the browser client, the desktop client, or both.
//
//   node server.mjs --set-password            choose the teacher password (stored as a hash)
//   node server.mjs --world ~/luanti-hub/world
//
//   --world DIR      the world folder (default ~/luanti-hub/world)
//   --port N         default 30067
//   --host ADDR      default 127.0.0.1. Anything else exposes the login page to that network.
//   --cert F --key F serve HTTPS. Without them it is plain HTTP, which is fine on 127.0.0.1 only.
//   --config FILE    where the password hash lives (default ~/.config/luanti-dashboard.json)

import http from 'node:http';
import https from 'node:https';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { checkCommand } from './commands.mjs';
import { hashPassword, checkPassword, Sessions, FailureLimit } from './auth.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));

function arg(name, dflt) {
  const i = process.argv.indexOf('--' + name);
  return i < 0 ? dflt : process.argv[i + 1];
}
const flag = (name) => process.argv.includes('--' + name);

const home = os.homedir();
const worldDir = path.resolve((arg('world', path.join(home, 'luanti-hub/world'))).replace(/^~/, home));
const port = parseInt(arg('port', '30067'), 10);
const host = arg('host', '127.0.0.1');
const certFile = arg('cert');
const keyFile = arg('key');
const configFile = arg('config', path.join(home, '.config/luanti-dashboard.json'));
const stateFile = path.join(worldDir, 'dashboard/state.json');
const commandsFile = path.join(worldDir, 'dashboard/commands.jsonl');
const STALE_S = 10;

function readConfig() {
  try {
    return JSON.parse(fs.readFileSync(configFile, 'utf8'));
  } catch {
    return {};
  }
}

async function setPassword() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const ask = (q) => new Promise((res) => rl.question(q, res));
  // The terminal echoes what is typed. This is the teacher's own computer.
  const a = await ask('New teacher password (8 or more characters): ');
  const b = await ask('Again: ');
  rl.close();
  if (a !== b) { console.error('They do not match. Nothing saved.'); process.exit(1); }
  if (a.length < 8) { console.error('Too short. Nothing saved.'); process.exit(1); }
  fs.mkdirSync(path.dirname(configFile), { recursive: true });
  fs.writeFileSync(configFile, JSON.stringify({ password: hashPassword(a) }, null, 2), { mode: 0o600 });
  console.log('Saved to ' + configFile);
}

if (flag('set-password')) {
  await setPassword();
  process.exit(0);
}

const config = readConfig();
if (!config.password) {
  console.error('No teacher password yet. Run:  node server.mjs --set-password');
  process.exit(1);
}

const sessions = new Sessions();
const failures = new FailureLimit();
const secure = !!(certFile && keyFile);
const COOKIE = 'dash';

function cookieToken(req) {
  const m = /(?:^|;\s*)dash=([0-9a-f]+)/.exec(req.headers.cookie || '');
  return m ? m[1] : '';
}
function signedIn(req) {
  return sessions.valid(cookieToken(req));
}

function send(res, status, body, type = 'application/json', extra = {}) {
  res.writeHead(status, {
    'Content-Type': type,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; frame-ancestors 'none'",
    ...extra,
  });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

function readBody(req, limit = 4096) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) { reject(new Error('too large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); }
      catch { reject(new Error('bad json')); }
    });
    req.on('error', reject);
  });
}

// A state-changing request must come from this page: a custom header, which a form on another
// site cannot add, and the cookie is SameSite=Strict as well.
function fromThisPage(req) {
  return req.headers['x-dashboard'] === '1';
}

const page = fs.readFileSync(path.join(here, 'public/index.html'));

async function handle(req, res) {
  const url = new URL(req.url, 'http://x');
  if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
    return send(res, 200, page, 'text/html; charset=utf-8');
  }
  if (req.method === 'POST' && url.pathname === '/api/login') {
    if (!fromThisPage(req)) return send(res, 403, { error: 'no' });
    const who = req.socket.remoteAddress || '';
    if (failures.blocked(who)) return send(res, 429, { error: 'Too many tries. Wait a minute.' });
    let body;
    try { body = await readBody(req); } catch { return send(res, 400, { error: 'bad request' }); }
    if (typeof body.password === 'string' && checkPassword(body.password, config.password)) {
      const token = sessions.open();
      const attrs = `${COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=43200` + (secure ? '; Secure' : '');
      return send(res, 200, { ok: true }, 'application/json', { 'Set-Cookie': attrs });
    }
    failures.fail(who);
    return send(res, 401, { error: 'That password is not right.' });
  }
  if (req.method === 'POST' && url.pathname === '/api/logout') {
    sessions.close(cookieToken(req));
    return send(res, 200, { ok: true }, 'application/json', { 'Set-Cookie': `${COOKIE}=; Max-Age=0; Path=/` });
  }
  if (!signedIn(req)) {
    if (url.pathname.startsWith('/api/')) return send(res, 401, { error: 'sign in' });
    return send(res, 404, 'Not found', 'text/plain');
  }
  if (req.method === 'GET' && url.pathname === '/api/state') {
    let text;
    try { text = fs.readFileSync(stateFile, 'utf8'); }
    catch { return send(res, 200, { offline: true, reason: 'No state file yet. Is the server running with the classroom mod?' }); }
    let state;
    try { state = JSON.parse(text); } catch { return send(res, 503, { error: 'state file unreadable' }); }
    const age = Math.floor(Date.now() / 1000) - state.t;
    // The mod writes an empty list as null.
    for (const k of ['players', 'not_online', 'results']) if (!Array.isArray(state[k])) state[k] = [];
    return send(res, 200, { ...state, age_s: age, stale: age > STALE_S });
  }
  if (req.method === 'POST' && url.pathname === '/api/command') {
    if (!fromThisPage(req)) return send(res, 403, { error: 'no' });
    let body;
    try { body = await readBody(req); } catch { return send(res, 400, { error: 'bad request' }); }
    const checked = checkCommand(body);
    if (checked.error) return send(res, 400, { error: checked.error });
    const id = crypto.randomBytes(6).toString('hex');
    fs.mkdirSync(path.dirname(commandsFile), { recursive: true });
    fs.appendFileSync(commandsFile, JSON.stringify({ id, ...checked.cmd }) + '\n');
    return send(res, 200, { id });
  }
  return send(res, 404, 'Not found', 'text/plain');
}

const onRequest = (req, res) => {
  handle(req, res).catch((err) => {
    console.error('request failed:', err.message);
    if (!res.headersSent) send(res, 500, { error: 'server error' });
  });
};

const server = secure
  ? https.createServer({ cert: fs.readFileSync(certFile), key: fs.readFileSync(keyFile) }, onRequest)
  : http.createServer(onRequest);

server.listen(port, host, () => {
  console.log(`Dashboard on ${secure ? 'https' : 'http'}://${host}:${port}/  (world ${worldDir})`);
  if (host !== '127.0.0.1' && !secure) console.log('Warning: not on 127.0.0.1 and not HTTPS. The password would cross the network in the clear.');
});
