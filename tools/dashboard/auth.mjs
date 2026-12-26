// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Eric Brown
//
// The teacher password and the sessions it opens. The password is kept as a salted scrypt
// hash in a file outside every repo. Sessions live in memory, so a restart signs everyone out.

import crypto from 'node:crypto';

export function hashPassword(password, salt = crypto.randomBytes(16)) {
  const key = crypto.scryptSync(password, salt, 32);
  return { salt: salt.toString('hex'), hash: key.toString('hex') };
}

export function checkPassword(password, stored) {
  if (!stored || !stored.salt || !stored.hash) return false;
  const key = crypto.scryptSync(password, Buffer.from(stored.salt, 'hex'), 32);
  const want = Buffer.from(stored.hash, 'hex');
  return key.length === want.length && crypto.timingSafeEqual(key, want);
}

export class Sessions {
  constructor(ttlMs = 12 * 3600 * 1000, now = () => Date.now()) {
    this.ttl = ttlMs;
    this.now = now;
    this.map = new Map();
  }
  // `who` is the game account the session was opened with, or '' for the dashboard password.
  open(who = '') {
    const token = crypto.randomBytes(24).toString('hex');
    this.map.set(token, this.now() + this.ttl);
    this.names = this.names || new Map();
    this.names.set(token, who);
    return token;
  }
  who(token) {
    return this.valid(token) ? (this.names?.get(token) || '') : '';
  }
  valid(token) {
    const until = this.map.get(token);
    if (!until) return false;
    if (until < this.now()) {
      this.map.delete(token);
      return false;
    }
    return true;
  }
  close(token) {
    this.map.delete(token);
  }
}

// At most `limit` failed attempts per address in `windowMs`.
export class FailureLimit {
  constructor(limit = 5, windowMs = 60000, now = () => Date.now()) {
    this.limit = limit;
    this.windowMs = windowMs;
    this.now = now;
    this.by = new Map();
  }
  blocked(key) {
    const list = (this.by.get(key) || []).filter((t) => t > this.now() - this.windowMs);
    this.by.set(key, list);
    return list.length >= this.limit;
  }
  fail(key) {
    const list = this.by.get(key) || [];
    list.push(this.now());
    this.by.set(key, list);
  }
}
