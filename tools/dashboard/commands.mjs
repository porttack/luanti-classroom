// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Eric Brown
//
// What the dashboard may ask the server to do. The mod accepts only these too
// (mod/classroom/dashboard.lua), so this is a first check, not the only one.

const NAME = /^[A-Za-z0-9_-]{1,20}$/;
const MAX_CLASS = 10;
const MAX_TEAM = 10;
const ROLES = 4;
const PLACES = ['creative', 'ocean', 'survival', 'pvp', 'museum'];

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
    case 'area_open':
      if (!PLACES.includes(body.place)) return { error: 'bad place' };
      if (typeof body.open !== 'boolean') return { error: 'bad setting' };
      return { cmd: { cmd: 'area_open', place: body.place, open: body.open } };
    // What one student may do in survival or pvp.
    case 'limit':
      if (typeof body.name !== 'string' || !NAME.test(body.name)) return { error: 'bad name' };
      if (body.place !== 'survival' && body.place !== 'pvp') return { error: 'bad place' };
      if (!['play', 'look', 'ban'].includes(body.level)) return { error: 'bad level' };
      return { cmd: { cmd: 'limit', name: body.name, place: body.place, level: body.level } };
    case 'team_set': {
      if (typeof body.name !== 'string' || !NAME.test(body.name)) return { error: 'bad name' };
      if (!Number.isInteger(body.team) || body.team < 0 || body.team > MAX_TEAM) return { error: 'bad team' };
      return { cmd: { cmd: 'team_set', name: body.name, team: body.team } };
    }
    // The server turns the password into the game's scrambled form before passing it on.
    case 'set_password':
      if (typeof body.name !== 'string' || !NAME.test(body.name)) return { error: 'bad name' };
      if (typeof body.password !== 'string' || !/^[\x21-\x7e][\x20-\x7e]{2,62}[\x21-\x7e]$/.test(body.password)) {
        return { error: 'Use 4 to 64 plain characters, with no space at either end' };
      }
      return { cmd: { cmd: 'set_password', name: body.name, password: body.password } };
    case 'note_question': {
      if (typeof body.text !== 'string') return { error: 'no question' };
      return { cmd: { cmd: 'note_question', text: body.text.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 300) } };
    }
    case 'note_open': {
      const c = className(body.class);
      if (c === null) return { error: 'bad class' };
      return { cmd: { cmd: 'note_open', class: c } };
    }
    case 'role_set':
      if (typeof body.name !== 'string' || !NAME.test(body.name)) return { error: 'bad name' };
      if (!Number.isInteger(body.role) || body.role < 0 || body.role > ROLES) return { error: 'bad role' };
      return { cmd: { cmd: 'role_set', name: body.name, role: body.role } };
    case 'role_def': {
      if (!Number.isInteger(body.role) || body.role < 1 || body.role > ROLES) return { error: 'bad role' };
      if (typeof body.name !== 'string') return { error: 'no name' };
      if (![body.place, body.dig, body.fly].every((v) => typeof v === 'boolean')) return { error: 'bad setting' };
      const name = body.name.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 20);
      return { cmd: { cmd: 'role_def', role: body.role, name, place: body.place, dig: body.dig, fly: body.fly } };
    }
    case 'role_all': {
      const c = className(body.class);
      if (c === null) return { error: 'bad class' };
      if (!['deal', 'rotate', 'clear'].includes(body.how)) return { error: 'bad request' };
      return { cmd: { cmd: 'role_all', class: c, how: body.how } };
    }
    case 'team_name': {
      if (!Number.isInteger(body.team) || body.team < 1 || body.team > MAX_TEAM) return { error: 'bad team' };
      if (typeof body.name !== 'string') return { error: 'no name' };
      return { cmd: { cmd: 'team_name', team: body.team, name: body.name.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 20) } };
    }
    case 'team_share':
      if (typeof body.on !== 'boolean') return { error: 'bad setting' };
      return { cmd: { cmd: 'team_share', on: body.on } };
    case 'team_split': {
      const c = className(body.class);
      if (c === null) return { error: 'bad class' };
      if (!Number.isInteger(body.count) || body.count < 2 || body.count > MAX_TEAM) return { error: 'bad team count' };
      return { cmd: { cmd: 'team_split', class: c, count: body.count } };
    }
    case 'team_clear': {
      const c = className(body.class);
      if (c === null) return { error: 'bad class' };
      return { cmd: { cmd: 'team_clear', class: c } };
    }
    case 'ctf_start': {
      if (!isClass(body.class)) return { error: 'pick one class' };
      const goal = body.goal === undefined ? 3 : body.goal;
      if (!Number.isInteger(goal) || goal < 1 || goal > 20) return { error: 'bad goal' };
      return { cmd: { cmd: 'ctf_start', class: body.class, goal } };
    }
    case 'ctf_stop':
      if (!isClass(body.class)) return { error: 'pick one class' };
      return { cmd: { cmd: 'ctf_stop', class: body.class } };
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
