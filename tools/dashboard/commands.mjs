// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Eric Brown
//
// What the dashboard may ask the server to do. The mod accepts only these too
// (mod/classroom/dashboard.lua), so this is a first check, not the only one.

const NAME = /^[A-Za-z0-9_-]{1,20}$/;
const MAX_CLASS = 10;

const isClass = (n) => Number.isInteger(n) && n >= 0 && n <= MAX_CLASS;

// "all", one class number, or a list of them (without repeats).
function className(c) {
  if (c === 'all') return 'all';
  if (isClass(c)) return c;
  if (Array.isArray(c) && c.length > 0 && c.length <= MAX_CLASS + 1 && c.every(isClass)) {
    return [...new Set(c)].sort((a, b) => a - b);
  }
  return null;
}

// Returns { id-less command object } or { error }.
export function checkCommand(body) {
  if (!body || typeof body !== 'object') return { error: 'not a command' };
  switch (body.cmd) {
    case 'pause':
    case 'resume':
    case 'allow':
    case 'block':
    case 'hub':
    case 'kick':
    case 'reset_password':
      if (typeof body.name !== 'string' || !NAME.test(body.name)) return { error: 'bad name' };
      return { cmd: { cmd: body.cmd, name: body.name } };
    // Take the teacher who is signed in (the server adds `who`) to a student's plot.
    case 'visit': {
      if (typeof body.name !== 'string' || !NAME.test(body.name)) return { error: 'bad name' };
      if (body.place !== 'plot' && body.place !== 'ocean') return { error: 'bad place' };
      return { cmd: { cmd: 'visit', name: body.name, place: body.place } };
    }
    case 'pause_class':
    case 'resume_class':
    case 'allow_class':
    case 'block_class':
    case 'block_offline_class': {
      const c = className(body.class);
      if (c === null) return { error: 'bad class' };
      return { cmd: { cmd: body.cmd, class: c } };
    }
    case 'say': {
      if (typeof body.text !== 'string') return { error: 'no text' };
      const text = body.text.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 200);
      if (!text) return { error: 'no text' };
      return { cmd: { cmd: 'say', text } };
    }
    default:
      return { error: 'unknown command' };
  }
}
