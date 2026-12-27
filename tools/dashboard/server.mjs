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
//   --page-port N      like --page-origin, when the address is not known ahead of time: the game
//                      page at this port on whatever host name the request came to
//   --page-origin URL  the game page that may show this page in a side pane, for example
//                    https://127.0.0.1:30000 (the origin only). Lets that page ask "is the teacher
//                    signed in?" and frame this one. Without it, nothing may frame the dashboard.
//                    It also lets a teacher's game sign-in open a dashboard session (see gameauth.mjs).
//   --under PATH     a web server on this computer passes requests for PATH here (the Docker
//                    image: /dashboard/ on the game page's own address). Plain HTTP, and the
//                    caller's address is taken from X-Forwarded-For, so keep --host 127.0.0.1.
//   --owner NAME     the server owner (the game's `name` setting). Their game password, or any
//                    teacher's, signs in to the dashboard. With it, --set-password is optional.
//   --publish DIR    write DIR/classroom-state.json every few seconds: the teacher's switches that
//                    the game page obeys (sound off for everyone). Point it at the folder the proxy
//                    serves the game page from.

import http from 'node:http';
import https from 'node:https';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { checkCommand } from './commands.mjs';
import { notesCsv } from './notes.mjs';
import { hashPassword, checkPassword, Sessions, FailureLimit } from './auth.mjs';
import { isTeacher, checkTeacherLogin, teacherAccounts, teacherWithPassword, rosterName, passwordEntry } from './gameauth.mjs';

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
const NAME_OK = /^[A-Za-z0-9_-]{1,20}$/;
const pageOrigin = arg('page-origin', '');
const pagePort = arg('page-port', '');
// The origin of the game page that may show this one, for this request. With --page-port
// it is whatever host name the request itself came to, at that port, for a server whose
// address is not known ahead of time.
function gameOrigin(req) {
  if (pageOrigin) return pageOrigin;
  if (!pagePort) return '';
  const m = /^(\[[0-9a-fA-F:]+\]|[A-Za-z0-9.-]+)(:\d+)?$/.exec(req.headers.host || '');
  return m ? `https://${m[1].toLowerCase()}${pagePort === '443' ? '' : ':' + pagePort}` : '';
}
const under = arg('under', '');
const owner = arg('owner', '');
const publishDir = arg('publish') ? path.resolve(arg('publish').replace(/^~/, home)) : '';
const settingsFile = path.join(path.dirname(configFile), 'luanti-dashboard-settings.json');
// The teacher's switches. Kept across restarts.
const settings = { mute: false };
try {
  const saved = JSON.parse(fs.readFileSync(settingsFile, 'utf8'));
  if (typeof saved.mute === 'boolean') settings.mute = saved.mute;
} catch { /* first run */ }
function saveSettings() {
  try { fs.mkdirSync(path.dirname(settingsFile), { recursive: true }); fs.writeFileSync(settingsFile, JSON.stringify(settings)); }
  catch (err) { console.error('could not save settings:', err.message); }
}
// The game page reads this file. It carries a time so the page can ignore an old one:
// if the dashboard is stopped, sound goes back to the players' own settings.
function publish() {
  if (!publishDir) return;
  try {
    const tmp = path.join(publishDir, '.classroom-state.tmp');
    fs.writeFileSync(tmp, JSON.stringify({ mute: settings.mute, t: Math.floor(Date.now() / 1000) }));
    fs.renameSync(tmp, path.join(publishDir, 'classroom-state.json'));
  } catch { /* the folder may be gone while the page is rebuilt; the next tick tries again */ }
}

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
if (!config.password && !flag('owner')) {
  console.error('No teacher password yet. Run:  node server.mjs --set-password');
  process.exit(1);
}

const sessions = new Sessions();
const failures = new FailureLimit();
const secure = !!(certFile && keyFile);
const COOKIE = 'dash';
const cookiePath = under || '/';
// Who is asking, for counting wrong passwords. Behind the proxy, it says.
const caller = (req) => (under && req.headers['x-forwarded-for']) || req.socket.remoteAddress || '';
const sessionCookie = (req, token) => `${COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=${cookiePath}; Max-Age=43200`
  + (secure || (under && req.headers['x-forwarded-proto'] === 'https') ? '; Secure' : '');

function cookieToken(req) {
  const m = /(?:^|;\s*)dash=([0-9a-f]+)/.exec(req.headers.cookie || '');
  return m ? m[1] : '';
}
function signedIn(req) {
  return sessions.valid(cookieToken(req));
}

function send(res, status, body, type = 'application/json', extra = {}) {
  const origin = res.gameOrigin || '';
  res.writeHead(status, {
    'Content-Type': type,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; frame-ancestors " + (origin || "'none'"),
    // The game page is cross-origin isolated, so it only frames a page that allows it (CORP)
    // and is itself cross-origin isolated (COEP).
    ...(origin ? { 'Cross-Origin-Resource-Policy': 'cross-origin', 'Cross-Origin-Embedder-Policy': 'require-corp' } : {}),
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

// Under the game page's own address, its requests are same-origin, and a browser leaves the
// Origin off those that only read. It says so in Sec-Fetch-Site instead.
const fromGamePage = (req) => !!gameOrigin(req) && (req.headers.origin === gameOrigin(req)
  || (!!under && !req.headers.origin && req.headers['sec-fetch-site'] === 'same-origin'));

// The game page asks whether this browser is signed in, with its cookie. Only that page
// is let read the answer.
function corsFor(req) {
  const origin = gameOrigin(req);
  return fromGamePage(req)
    ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Credentials': 'true', Vary: 'Origin' }
    : {};
}

async function handle(req, res) {
  const url = new URL(req.url, 'http://x');
  // Signing in with a teacher's game account. Only the game page may do this (it must send its
  // own origin), and the page asks first, so a student's password is never sent here.
  if (req.method === 'GET' && url.pathname === '/api/game-teacher') {
    if (!fromGamePage(req)) return send(res, 403, { error: 'no' });
    const name = url.searchParams.get('name') || '';
    return send(res, 200, { teacher: NAME_OK.test(name) && isTeacher(worldDir, name, owner) }, 'application/json', corsFor(req));
  }
  // What a typed name is on the roster. It answers only for a name that already matches, so it
  // says nothing the game's own "not on the class list" refusal does not.
  if (req.method === 'GET' && url.pathname === '/api/roster-name') {
    if (!fromGamePage(req)) return send(res, 403, { error: 'no' });
    const typed = (url.searchParams.get('name') || '').slice(0, 60);
    return send(res, 200, { name: rosterName(worldDir, typed) }, 'application/json', corsFor(req));
  }
  if (req.method === 'POST' && url.pathname === '/api/game-login') {
    if (!fromGamePage(req)) return send(res, 403, { error: 'no' });
    const who = caller(req);
    if (failures.blocked(who)) return send(res, 429, { error: 'Too many tries. Wait a minute.' }, 'application/json', corsFor(req));
    let body;
    try { body = await readBody(req); } catch { return send(res, 400, { error: 'bad request' }, 'application/json', corsFor(req)); }
    if (typeof body.name === 'string' && typeof body.password === 'string' && NAME_OK.test(body.name)
        && checkTeacherLogin(worldDir, body.name, body.password, owner)) {
      const token = sessions.open(body.name);
      return send(res, 200, { ok: true }, 'application/json', { ...corsFor(req), 'Set-Cookie': sessionCookie(req, token) });
    }
    failures.fail(who);
    return send(res, 401, { error: 'no' }, 'application/json', corsFor(req));
  }
  if (req.method === 'GET' && url.pathname === '/api/me') {
    return signedIn(req)
      ? send(res, 200, { ok: true }, 'application/json', corsFor(req))
      : send(res, 401, { error: 'sign in' }, 'application/json', corsFor(req));
  }
  if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
    return send(res, 200, page, 'text/html; charset=utf-8');
  }
  if (req.method === 'POST' && url.pathname === '/api/login') {
    if (!fromThisPage(req)) return send(res, 403, { error: 'no' });
    const who = caller(req);
    if (failures.blocked(who)) return send(res, 429, { error: 'Too many tries. Wait a minute.' });
    let body;
    try { body = await readBody(req); } catch { return send(res, 400, { error: 'bad request' }); }
    const typed = typeof body.password === 'string' ? body.password : '';
    // the dashboard's own password, or else a teacher's game password
    const own = !!config.password && checkPassword(typed, config.password);
    const teacher = own ? null : teacherWithPassword(worldDir, typed, owner);
    if (own || teacher) {
      const token = sessions.open(teacher || undefined);
      return send(res, 200, { ok: true }, 'application/json', { 'Set-Cookie': sessionCookie(req, token) });
    }
    if (!config.password && !teacherAccounts(worldDir, owner).length) {
      return send(res, 401, { error: 'Sign in to the game as teacher first, to choose your password.' });
    }
    failures.fail(who);
    return send(res, 401, { error: 'That password is not right.' });
  }
  if (req.method === 'POST' && url.pathname === '/api/logout') {
    sessions.close(cookieToken(req));
    return send(res, 200, { ok: true }, 'application/json', { 'Set-Cookie': `${COOKIE}=; Max-Age=0; Path=${cookiePath}` });
  }
  if (!signedIn(req)) {
    if (url.pathname.startsWith('/api/')) return send(res, 401, { error: 'sign in' });
    return send(res, 404, 'Not found', 'text/plain');
  }
  if (req.method === 'GET' && url.pathname === '/api/notes.csv') {
    let data = {};
    try { data = JSON.parse(fs.readFileSync(path.join(worldDir, 'dashboard/notes.json'), 'utf8')); } catch { /* no notes yet */ }
    return send(res, 200, notesCsv(data), 'text/csv; charset=utf-8', { 'Content-Disposition': 'attachment; filename="notes.csv"' });
  }
  if (req.method === 'GET' && url.pathname === '/api/state') {
    let text;
    try { text = fs.readFileSync(stateFile, 'utf8'); }
    catch { return send(res, 200, { offline: true, reason: 'No state file yet. Is the server running with the classroom mod?' }); }
    let state;
    try { state = JSON.parse(text); } catch { return send(res, 503, { error: 'state file unreadable' }); }
    const age = Math.floor(Date.now() / 1000) - state.t;
    // The mod writes an empty list as null.
    for (const k of ['players', 'not_online', 'results', 'ctf', 'team_defs']) if (!Array.isArray(state[k])) state[k] = [];
    return send(res, 200, { ...state, age_s: age, stale: age > STALE_S, mute: settings.mute });
  }
  if (req.method === 'POST' && url.pathname === '/api/settings') {
    if (!fromThisPage(req)) return send(res, 403, { error: 'no' });
    let body;
    try { body = await readBody(req); } catch { return send(res, 400, { error: 'bad request' }); }
    if (typeof body.mute !== 'boolean') return send(res, 400, { error: 'bad setting' });
    settings.mute = body.mute;
    saveSettings();
    publish();
    return send(res, 200, { mute: settings.mute });
  }
  if (req.method === 'POST' && url.pathname === '/api/command') {
    if (!fromThisPage(req)) return send(res, 403, { error: 'no' });
    let body;
    // a pasted class list is longer than any other request
    try { body = await readBody(req, 16384); } catch { return send(res, 400, { error: 'bad request' }); }
    const checked = checkCommand(body);
    if (checked.error) return send(res, 400, { error: checked.error });
    // Going to a plot moves the teacher's own character, so the session must come from the game.
    if (checked.cmd.cmd === 'visit') {
      checked.cmd.who = sessions.who(cookieToken(req));
      if (!checked.cmd.who) return send(res, 400, { error: 'Sign in through the game page to go to a plot.' });
    }
    if (checked.cmd.cmd === 'set_password') {
      const { name, password } = checked.cmd;
      checked.cmd = { cmd: 'set_password', name, hash: passwordEntry(name, password) };
    }
    const id = crypto.randomBytes(6).toString('hex');
    fs.mkdirSync(path.dirname(commandsFile), { recursive: true });
    fs.appendFileSync(commandsFile, JSON.stringify({ id, ...checked.cmd }) + '\n');
    return send(res, 200, { id, ...(checked.skipped?.length ? { skipped: checked.skipped } : {}) });
  }
  return send(res, 404, 'Not found', 'text/plain');
}

const onRequest = (req, res) => {
  res.gameOrigin = gameOrigin(req);
  handle(req, res).catch((err) => {
    console.error('request failed:', err.message);
    if (!res.headersSent) send(res, 500, { error: 'server error' });
  });
};

const server = secure
  ? https.createServer({ cert: fs.readFileSync(certFile), key: fs.readFileSync(keyFile) }, onRequest)
  : http.createServer(onRequest);

if (publishDir) { publish(); setInterval(publish, 4000); }

server.listen(port, host, () => {
  console.log(`Dashboard on ${secure ? 'https' : 'http'}://${host}:${port}/  (world ${worldDir})`);
  if (host !== '127.0.0.1' && !secure) console.log('Warning: not on 127.0.0.1 and not HTTPS. The password would cross the network in the clear.');
});
