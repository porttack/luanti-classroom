// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Eric Brown
//
// What the dashboard may ask the server to do. The mod accepts only these too
// (mod/classroom/dashboard.lua), so this is a first check, not the only one.

const NAME = /^[A-Za-z0-9_-]{1,20}$/;
const MAX_CLASS = 10;

function className(c) {
  if (c === 'all') return 'all';
  if (Number.isInteger(c) && c >= 0 && c <= MAX_CLASS) return c;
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
      if (typeof body.name !== 'string' || !NAME.test(body.name)) return { error: 'bad name' };
      return { cmd: { cmd: body.cmd, name: body.name } };
    case 'pause_class':
    case 'resume_class':
    case 'allow_class':
    case 'block_class': {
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
