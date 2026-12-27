// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Eric Brown
//
// Signing in to the dashboard with a teacher's game account, so the teacher types one
// name and password, not two. Reads the world's account file (auth.sqlite) and the roster
// and checks the password the way the game does (SRP: the stored value is a verifier).
// It never writes either file, and a student's password is never sent here: the game page
// asks first whether the name is a teacher.

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const here = path.dirname(fileURLToPath(import.meta.url));
const N = BigInt('0x' + fs.readFileSync(path.join(here, 'srp_n2048.hex'), 'utf8').trim());
const G = 2n;

function modPow(b, e, m) {
  let r = 1n; b %= m;
  while (e > 0n) { if (e & 1n) r = (r * b) % m; e >>= 1n; b = (b * b) % m; }
  return r;
}
const sha256 = (...parts) => crypto.createHash('sha256').update(Buffer.concat(parts.map((p) => Buffer.from(p)))).digest();

// The game stores "#1#<salt, base64>#<verifier, base64>". x = H(salt | H(lowercase(name) ":" password)),
// and the verifier is g^x mod N (the same as util/srp.cpp and util/auth.cpp in the game).
export function passwordMatches(name, password, stored) {
  const m = /^#1#([^#]+)#([^#]+)$/.exec(stored || '');
  if (!m || !password) return false;
  const salt = Buffer.from(m[1], 'base64');
  const want = BigInt('0x' + Buffer.from(m[2], 'base64').toString('hex'));
  const x = BigInt('0x' + sha256(salt, sha256(name.toLowerCase(), ':', password)).toString('hex'));
  return modPow(G, x, N) === want;
}

// Middle schoolers type their names every which way. Capitals, spaces and periods are ignored:
// "maria c" finds MariaC on the roster. Returns the name as the roster spells it, or null if
// nothing matches or more than one name does (mod/classroom/roster.lua does the same).
const loose = (s) => s.replace(/[\s.]+/g, '').toLowerCase();
export function rosterName(worldDir, typed) {
  let text = '';
  try { text = fs.readFileSync(path.join(worldDir, 'roster.txt'), 'utf8'); } catch { return null; }
  const names = text.split('\n').map((l) => l.replace(/#.*$/, '').trim().split(/\s+/)[0]).filter(Boolean);
  const exact = typed.replace(/[\s.]+/g, '');
  if (names.includes(exact)) return exact;
  const found = [...new Set(names.filter((n) => loose(n) === loose(typed)))];
  return found.length === 1 ? found[0] : null;
}

// A new password in the form the game keeps it (util/auth.cpp): a salt and a verifier, never the
// password itself. The dashboard uses it so a password a teacher sets is not written to disk.
export function passwordEntry(name, password, salt = crypto.randomBytes(16)) {
  const x = BigInt('0x' + sha256(salt, sha256(name.toLowerCase(), ':', password)).toString('hex'));
  let hex = modPow(G, x, N).toString(16);
  if (hex.length % 2) hex = '0' + hex;
  const b64 = (b) => b.toString('base64').replace(/=+$/, '');
  return '#1#' + b64(salt) + '#' + b64(Buffer.from(hex, 'hex'));
}

// Names marked "t" in roster.txt.
export function rosterTeachers(worldDir) {
  const out = new Set();
  let text = '';
  try { text = fs.readFileSync(path.join(worldDir, 'roster.txt'), 'utf8'); } catch { return out; }
  for (const raw of text.split('\n')) {
    const line = raw.replace(/#.*$/, '').trim();
    if (!line) continue;
    const [name, ...rest] = line.split(/\s+/);
    if (rest.some((t) => t === 't' || t === 'T')) out.add(name);
  }
  return out;
}

function withAuth(worldDir, fn) {
  let db;
  try {
    db = new DatabaseSync(path.join(worldDir, 'auth.sqlite'), { readOnly: true });
    return fn(db);
  } catch {
    return undefined;
  } finally {
    try { db?.close(); } catch { /* already closed */ }
  }
}

const storedPassword = (worldDir, name) => withAuth(worldDir,
  (db) => db.prepare('SELECT password FROM auth WHERE name = ?').get(name)?.password);

// A teacher is a name marked t in the roster, an account with the server privilege, or the
// server owner (the `name` setting, when the caller knows it). Never before the account
// exists: the game page would then try the password too soon and not try again.
export function isTeacher(worldDir, name, owner = '') {
  if (!storedPassword(worldDir, name)) return false;
  if (rosterTeachers(worldDir).has(name) || (owner && name === owner)) return true;
  return withAuth(worldDir, (db) => !!db.prepare(
    "SELECT 1 FROM auth a JOIN user_privileges p ON p.id = a.id WHERE a.name = ? AND p.privilege = 'server'",
  ).get(name)) === true;
}

// The teachers who have an account to sign in with.
export function teacherAccounts(worldDir, owner = '') {
  const withPriv = withAuth(worldDir, (db) => db.prepare(
    "SELECT a.name FROM auth a JOIN user_privileges p ON p.id = a.id WHERE p.privilege = 'server'",
  ).all().map((r) => r.name)) || [];
  return [...new Set([owner, ...rosterTeachers(worldDir), ...withPriv])].filter((n) => n && storedPassword(worldDir, n));
}

// Whose game password this is, if a teacher's: the dashboard's sign-in asks for no name.
export function teacherWithPassword(worldDir, password, owner = '') {
  return teacherAccounts(worldDir, owner).find((n) => passwordMatches(n, password, storedPassword(worldDir, n))) || null;
}

// True if this is a teacher's account and the password is right.
export function checkTeacherLogin(worldDir, name, password, owner = '') {
  if (!isTeacher(worldDir, name, owner)) return false;
  return passwordMatches(name, password, storedPassword(worldDir, name));
}
