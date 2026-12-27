// Run:  node --test tools/dashboard/test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { passwordMatches, isTeacher, teacherWithPassword, checkTeacherLogin } from './gameauth.mjs';
import { checkCommand, parseClassList } from './commands.mjs';
import { hashPassword, checkPassword, Sessions, FailureLimit } from './auth.mjs';

test('commands: good ones pass, with only the fields they need', () => {
  assert.deepEqual(checkCommand({ cmd: 'pause', name: 'Test1', junk: 1 }).cmd, { cmd: 'pause', name: 'Test1' });
  assert.deepEqual(checkCommand({ cmd: 'pause_class', class: 3 }).cmd, { cmd: 'pause_class', class: 3 });
  assert.deepEqual(checkCommand({ cmd: 'resume_class', class: 'all' }).cmd, { cmd: 'resume_class', class: 'all' });
  assert.equal(checkCommand({ cmd: 'say', text: '  hello\u0007 there ' }).cmd.text, 'hello  there');
  assert.deepEqual(checkCommand({ cmd: 'reset_password', name: 'Test1' }).cmd, { cmd: 'reset_password', name: 'Test1' });
  assert.deepEqual(checkCommand({ cmd: 'visit', name: 'Test1', place: 'ocean', who: 'Evil' }).cmd, { cmd: 'visit', name: 'Test1', place: 'ocean' });
  assert.deepEqual(checkCommand({ cmd: 'team_set', name: 'Test1', team: 3 }).cmd, { cmd: 'team_set', name: 'Test1', team: 3 });
  assert.deepEqual(checkCommand({ cmd: 'team_split', class: [2, 1], count: 4 }).cmd, { cmd: 'team_split', class: [1, 2], count: 4 });
  assert.deepEqual(checkCommand({ cmd: 'ctf_start', class: 1 }).cmd, { cmd: 'ctf_start', class: 1, goal: 3 });
  assert.deepEqual(checkCommand({ cmd: 'ctf_stop', class: 1 }).cmd, { cmd: 'ctf_stop', class: 1 });
  assert.deepEqual(checkCommand({ cmd: 'allow', name: 'Test1' }).cmd, { cmd: 'allow', name: 'Test1' });
  assert.deepEqual(checkCommand({ cmd: 'block_class', class: 'all' }).cmd, { cmd: 'block_class', class: 'all' });
  assert.deepEqual(checkCommand({ cmd: 'allow_class', class: [3, 1, 3] }).cmd, { cmd: 'allow_class', class: [1, 3] });
  assert.deepEqual(checkCommand({ cmd: 'block_offline_class', class: [0] }).cmd, { cmd: 'block_offline_class', class: [0] });
});

test('commands: bad ones are refused', () => {
  for (const bad of [
    null, 'x', {}, { cmd: 'rm' }, { cmd: 'kick' }, { cmd: 'team_set', name: 'x', team: 11 }, { cmd: 'team_set', name: 'x', team: 1.5 }, { cmd: 'team_split', class: 1, count: 1 }, { cmd: 'team_split', class: 1, count: 11 }, { cmd: 'ctf_start', class: 'all' }, { cmd: 'ctf_start', class: [1] }, { cmd: 'ctf_start', class: 1, goal: 0 }, { cmd: 'ctf_stop' }, { cmd: 'visit', name: 'x', place: 'moon' }, { cmd: 'visit', name: '../x', place: 'plot' }, { cmd: 'reset_password' }, { cmd: 'reset_password', name: '../x' }, { cmd: 'kick', name: 'a b' }, { cmd: 'kick', name: '../x' },
    { cmd: 'pause', name: 'x'.repeat(21) }, { cmd: 'pause_class', class: 11 }, { cmd: 'pause_class', class: '3' },
    { cmd: 'pause_class', class: -1 }, { cmd: 'say', text: '   ' }, { cmd: 'say', text: 5 }, { cmd: 'block' }, { cmd: 'allow', name: 'a/b' }, { cmd: 'allow_class', class: 99 }, { cmd: 'allow_class', class: [] }, { cmd: 'allow_class', class: [1, 11] }, { cmd: 'allow_class', class: ['1'] },
  ]) assert.ok(checkCommand(bad).error, JSON.stringify(bad));
});

test('commands: a long message is cut', () => {
  assert.equal(checkCommand({ cmd: 'say', text: 'a'.repeat(500) }).cmd.text.length, 200);
});

test('password: right one passes, wrong one fails, hashes differ by salt', () => {
  const a = hashPassword('correct horse');
  assert.ok(checkPassword('correct horse', a));
  assert.ok(!checkPassword('correct hors', a));
  assert.ok(!checkPassword('', a));
  assert.notEqual(a.hash, hashPassword('correct horse').hash);
  assert.ok(!checkPassword('x', {}));
});

test('sessions expire', () => {
  let t = 0;
  const s = new Sessions(1000, () => t);
  const token = s.open();
  assert.ok(s.valid(token));
  t = 1001;
  assert.ok(!s.valid(token));
  assert.ok(!s.valid('nope'));
});

test('failures: five in a minute block, then it clears', () => {
  let t = 0;
  const f = new FailureLimit(5, 60000, () => t);
  for (let i = 0; i < 5; i++) { assert.ok(!f.blocked('a')); f.fail('a'); }
  assert.ok(f.blocked('a'));
  assert.ok(!f.blocked('b'));
  t = 61000;
  assert.ok(!f.blocked('a'));
});

// The value the game would store, worked out here a second way (Node's own Diffie-Hellman does
// g^x mod N) for a password made up on each run, so no password-like text sits in the repo.
function storedFor(name, password) {
  const sha = (...parts) => crypto.createHash('sha256').update(Buffer.concat(parts)).digest();
  const salt = crypto.randomBytes(16);
  const x = sha(salt, sha(Buffer.from(name.toLowerCase() + ':' + password)));
  const dh = crypto.createDiffieHellman(fs.readFileSync(new URL('./srp_n2048.hex', import.meta.url), 'utf8').trim(), 'hex', 2);
  dh.setPrivateKey(x);
  dh.generateKeys();
  return '#1#' + salt.toString('base64') + '#' + dh.getPublicKey('base64');
}
test('game passwords: the right one matches, others do not', () => {
  const right = 'a' + crypto.randomBytes(8).toString('hex');
  const stored = storedFor('Sy021', right);
  assert.equal(passwordMatches('Sy021', right, stored), true);
  assert.equal(passwordMatches('sy021', right, stored), true); // the game lowercases the name
  assert.equal(passwordMatches('Sy022', right, stored), false);
  assert.equal(passwordMatches('Sy021', right.toUpperCase(), stored), false);
  assert.equal(passwordMatches('Sy021', '', stored), false);
  assert.equal(passwordMatches('Sy021', right, ''), false);
  assert.equal(passwordMatches('Sy021', right, '#1#abc'), false);
});

// The demo: a pretend server for the page, on the static site.
import { createRequire } from 'node:module';
import { rosterName, passwordEntry } from './gameauth.mjs';
import { notesCsv, csvCell } from './notes.mjs';
import { build } from './make-demo.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const { createSim } = createRequire(import.meta.url)('./demo-sim.js');

function seeded(seed) { let x = seed; return () => { x = (x * 1664525 + 1013904223) % 4294967296; return x / 4294967296; }; }

test('demo: the page files are up to date with the real page and the simulation', () => {
  const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../assets/demo');
  for (const [name, text] of Object.entries(build())) assert.equal(fs.readFileSync(path.join(dir, name), 'utf8'), text, name + ' is stale: run node tools/dashboard/make-demo.mjs');
});

test('demo: students move, pause, take teams, and play a flag game', () => {
  const sim = createSim({ random: seeded(7), t0: 1000 });
  const names = (s) => s.players.map((p) => p.name);
  assert.deepEqual(names(sim.state()).sort(), ['Gizmo', 'Servo', 'Sprocket', 'Widget']);
  for (let i = 0; i < 10; i++) sim.tick(2);
  assert.ok(names(sim.state()).includes('Bolt'), 'Bolt arrives');
  assert.equal(sim.handle('/api/command', { cmd: 'pause', name: 'Sprocket' }).status, 200);
  assert.equal(sim.state().players.find((p) => p.name === 'Sprocket').paused, true);
  const area = sim.state().players.find((p) => p.name === 'Sprocket').area;
  for (let i = 0; i < 200; i++) sim.tick(2);
  assert.equal(sim.state().players.find((p) => p.name === 'Sprocket').area, area, 'a paused student stays put');
  sim.handle('/api/command', { cmd: 'resume', name: 'Sprocket' });
  sim.handle('/api/command', { cmd: 'team_split', class: 1, count: 2 });
  const teamed = sim.state().players.filter((p) => p.class === 1 && p.team > 0);
  assert.equal(teamed.length, sim.state().players.filter((p) => p.class === 1).length);
  assert.ok(new Set(teamed.map((p) => p.team)).size === 2);
  sim.handle('/api/command', { cmd: 'ctf_start', class: 1, goal: 2 });
  assert.equal(sim.state().ctf.length, 1);
  for (let i = 0; i < 600 && sim.state().ctf.length; i++) sim.tick(2);
  assert.equal(sim.state().ctf.length, 0, 'the game ends at the goal');
  assert.ok(sim.state().results.some((r) => /wins/.test(r.text)));
  assert.equal(sim.handle('/api/command', { cmd: 'visit', name: 'Sprocket', place: 'plot' }).status, 400);
});

test('demo: starting a flag game with nobody on a team says so', () => {
  const sim = createSim({ random: seeded(3), t0: 1000 });
  sim.handle('/api/command', { cmd: 'ctf_start', class: 2, goal: 3 });
  assert.equal(sim.state().ctf.length, 0);
  assert.ok(sim.state().results.some((r) => !r.ok));
});

test('demo: blocking removes a student, and the checkbox brings them back', () => {
  const sim = createSim({ random: seeded(5), t0: 1000 });
  sim.handle('/api/command', { cmd: 'block', name: 'Gizmo' });
  assert.ok(!sim.state().players.some((p) => p.name === 'Gizmo'));
  assert.equal(sim.state().not_online.find((p) => p.name === 'Gizmo').allowed, false);
  sim.handle('/api/command', { cmd: 'allow', name: 'Gizmo' });
  for (let i = 0; i < 6; i++) sim.tick(2);
  assert.ok(sim.state().players.some((p) => p.name === 'Gizmo'));
});

test('demo: a page with a world beside the pane hears the commands', () => {
  const sim = createSim({ random: seeded(5), t0: 1000 });
  const heard = [];
  sim.connect((b) => heard.push(b.cmd));
  assert.equal(sim.handle('/api/command', { cmd: 'visit', name: 'Sprocket', place: 'plot' }).status, 200);
  assert.equal(sim.handle('/api/command', { cmd: 'visit', name: 'Nobody', place: 'plot' }).status, 400);
  sim.handle('/api/command', { cmd: 'hub', name: 'Gizmo' });
  assert.deepEqual(heard, ['visit', 'visit', 'hub']);
});

test('commands: closing a place and limiting a student', () => {
  assert.deepEqual(checkCommand({ cmd: 'area_open', place: 'ocean', open: false, x: 1 }).cmd, { cmd: 'area_open', place: 'ocean', open: false });
  assert.ok(checkCommand({ cmd: 'area_open', place: 'hub', open: false }).error);
  assert.ok(checkCommand({ cmd: 'area_open', place: 'ocean', open: 'no' }).error);
  assert.deepEqual(checkCommand({ cmd: 'limit', name: 'Sy001', place: 'pvp', level: 'look' }).cmd, { cmd: 'limit', name: 'Sy001', place: 'pvp', level: 'look' });
  assert.ok(checkCommand({ cmd: 'limit', name: 'Sy001', place: 'creative', level: 'ban' }).error);
  assert.ok(checkCommand({ cmd: 'limit', name: 'Sy001', place: 'pvp', level: 'off' }).error);
});

test('demo: closed places and banned students are kept out', () => {
  const sim = createSim({ random: seeded(11), t0: 1000 });
  const send = (b) => sim.handle('/api/command', b);
  send({ cmd: 'area_open', place: 'creative', open: false });
  send({ cmd: 'limit', name: 'Gizmo', place: 'pvp', level: 'ban' });
  assert.equal(sim.state().places.find((p) => p.key === 'creative').open, false);
  for (let i = 0; i < 300; i++) {
    sim.tick(2);
    for (const p of sim.state().players) {
      assert.notEqual(p.area, 'creative');
      if (p.name === 'Gizmo') assert.notEqual(p.area, 'pvp');
    }
  }
  const all = [...sim.state().players, ...sim.state().not_online];
  assert.deepEqual(all.find((p) => p.name === 'Gizmo').limits, { pvp: 'ban' });
  assert.ok(all.every((p) => Number.isInteger(p.built_creative) && Number.isInteger(p.built_ocean)));
});

test('sign-in names: capitals, spaces and periods are ignored', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'roster-'));
  fs.writeFileSync(path.join(dir, 'roster.txt'), '# class\nMariaC 1 c1\nSamB 2\nsamb 3\nMrBrown t\n');
  assert.equal(rosterName(dir, 'maria c'), 'MariaC');
  assert.equal(rosterName(dir, '  MARIA C. '), 'MariaC');
  assert.equal(rosterName(dir, 'mr brown'), 'MrBrown');
  assert.equal(rosterName(dir, 'SamB'), 'SamB');   // typed exactly: that one
  assert.equal(rosterName(dir, 'SAMB'), null);     // two names it could be: do not guess
  assert.equal(rosterName(dir, 'Maria'), null);
  assert.equal(rosterName(dir, ''), null);
  fs.rmSync(dir, { recursive: true });
});

test('teams: ten of them, with your own names', () => {
  assert.equal(checkCommand({ cmd: 'team_set', name: 'Sy001', team: 10 }).cmd.team, 10);
  assert.ok(checkCommand({ cmd: 'team_set', name: 'Sy001', team: 11 }).error);
  assert.deepEqual(checkCommand({ cmd: 'team_name', team: 2, name: '  Reef\nCrew  ' }).cmd, { cmd: 'team_name', team: 2, name: 'Reef Crew' });
  assert.ok(checkCommand({ cmd: 'team_name', team: 0, name: 'x' }).error);
  assert.ok(checkCommand({ cmd: 'team_share', on: 1 }).error);
  const sim = createSim({ random: seeded(5), t0: 1000 });
  sim.handle('/api/command', { cmd: 'team_name', team: 9, name: 'Reef Crew' });
  sim.handle('/api/command', { cmd: 'team_share', on: true });
  assert.equal(sim.state().team_defs[8].name, 'Reef Crew');
  assert.equal(sim.state().team_defs[8].colour, 'Brown');
  assert.equal(sim.state().team_share, true);
  sim.handle('/api/command', { cmd: 'team_name', team: 9, name: '' });
  assert.equal(sim.state().team_defs[8].name, 'Brown');
});

test('roles: set what each may do, deal them to teams, rotate', () => {
  const def = { cmd: 'role_def', role: 2, name: 'Quartermaster', place: true, dig: false, fly: true };
  assert.deepEqual(checkCommand(def).cmd, def);
  assert.ok(checkCommand({ ...def, dig: 'no' }).error);
  assert.ok(checkCommand({ cmd: 'role_set', name: 'Sy001', role: 5 }).error);
  assert.ok(checkCommand({ cmd: 'role_all', class: 'all', how: 'burn' }).error);
  const sim = createSim({ random: seeded(9), t0: 1000 });
  const send = (b) => sim.handle('/api/command', b);
  send(def);
  assert.equal(sim.state().role_defs[1].dig, false);
  send({ cmd: 'team_set', name: 'Sprocket', team: 1 });
  send({ cmd: 'team_set', name: 'Gizmo', team: 1 });
  send({ cmd: 'role_all', class: 'all', how: 'deal' });
  const roleOf = (n) => [...sim.state().players, ...sim.state().not_online].find((p) => p.name === n).role;
  assert.deepEqual([roleOf('Sprocket'), roleOf('Gizmo')].sort(), [1, 2]);
  assert.equal(roleOf('Widget'), 0);
  send({ cmd: 'role_all', class: 'all', how: 'rotate' });
  assert.deepEqual([roleOf('Sprocket'), roleOf('Gizmo')].sort(), [2, 3]);
  send({ cmd: 'role_all', class: 'all', how: 'clear' });
  assert.equal(roleOf('Sprocket'), 0);
});

test('notes: the question, and a download a spreadsheet will not run', () => {
  assert.deepEqual(checkCommand({ cmd: 'note_question', text: ' What did\nyou see? ' }).cmd, { cmd: 'note_question', text: 'What did you see?' });
  assert.ok(checkCommand({ cmd: 'note_open', class: 'x' }).error);
  assert.equal(csvCell('=HYPERLINK("x")'), `"'=HYPERLINK(""x"")"`);
  assert.equal(csvCell('a, "b"\nc'), '"a, ""b""\nc"');
  const csv = notesCsv({ students: { Sy002: [{ q: 'Q', a: '-1', t: 0 }], Sy001: [{ q: 'Q', a: 'kelp', t: 0 }] } });
  assert.deepEqual(csv.split('\r\n').slice(0, 3), ['"Name","Question","Answer","Saved"', '"Sy001","Q","kelp","1970-01-01T00:00:00.000Z"', `"Sy002","Q","'-1","1970-01-01T00:00:00.000Z"`]);
  const sim = createSim({ random: seeded(2), t0: 1000 });
  sim.handle('/api/command', { cmd: 'note_question', text: 'What did you see?' });
  for (let i = 0; i < 200; i++) sim.tick(2);
  assert.ok([...sim.state().players, ...sim.state().not_online].some((p) => p.note));
  assert.match(sim.handle('/api/notes.csv').text, /What did you see\?/);
});

test('setting a password: checked, and scrambled the way the game keeps it', () => {
  assert.deepEqual(checkCommand({ cmd: 'set_password', name: 'Sy001', password: 'bluefrog', hash: 'x' }).cmd, { cmd: 'set_password', name: 'Sy001', password: 'bluefrog' });
  for (const password of ['abc', ' bluefrog', 'bluefrog ', 'blue\nfrog', 'x'.repeat(65), 7]) assert.ok(checkCommand({ cmd: 'set_password', name: 'Sy001', password }).error, JSON.stringify(password));
  const entry = passwordEntry('Sy001', 'bluefrog');
  assert.match(entry, /^#1#[A-Za-z0-9+/]+#[A-Za-z0-9+/]+$/);
  assert.ok(passwordMatches('Sy001', 'bluefrog', entry));
  assert.ok(!passwordMatches('Sy001', 'bluefrot', entry));
});

test('class list: names as make-roster.sh makes them, and what is left out', () => {
  const { students, skipped } = parseClassList('Eric Brown 7\n# a note\n\nmaria cruz\r\nJos\u00e9 de la O\u2019Hara 12\nPrince\nBrown, Eric\nMaria Chen 3\n');
  assert.deepEqual(students, [{ name: 'EricB', computer: 7 }, { name: 'MariaC' }, { name: 'JoseO', computer: 12 }]);
  assert.equal(skipped.length, 3);
  assert.match(skipped[0], /last name/);
  assert.match(skipped[1], /comma/);
  assert.match(skipped[2], /already MariaC/);
});

test('class list commands', () => {
  assert.deepEqual(checkCommand({ cmd: 'roster_add', class: 2, name: ' Eric  Brown ', computer: '7' }).cmd, { cmd: 'roster_add', class: 2, students: [{ name: 'EricB', computer: 7 }] });
  assert.deepEqual(checkCommand({ cmd: 'roster_add', class: 0, name: 'MariaCr', computer: '' }).cmd, { cmd: 'roster_add', class: 0, students: [{ name: 'MariaCr' }] });
  const r = checkCommand({ cmd: 'roster_import', class: 1, text: 'Ann Lee\nCher' });
  assert.deepEqual(r.cmd, { cmd: 'roster_add', class: 1, students: [{ name: 'AnnL' }] });
  assert.equal(r.skipped.length, 1);
  assert.deepEqual(checkCommand({ cmd: 'roster_remove', name: 'EricB', junk: 1 }).cmd, { cmd: 'roster_remove', name: 'EricB' });
  assert.deepEqual(checkCommand({ cmd: 'roster_remove_class', class: 3 }).cmd, { cmd: 'roster_remove_class', class: 3 });
  for (const bad of [
    { cmd: 'roster_add', class: 'all', name: 'A B' }, { cmd: 'roster_add', class: 1, name: '' }, { cmd: 'roster_add', class: 1, name: '../x /' },
    { cmd: 'roster_add', class: 1, name: 'Brown, Eric' }, { cmd: 'roster_add', class: 1, name: 'A B', computer: 0 },
    { cmd: 'roster_import', class: 1, text: '' }, { cmd: 'roster_import', class: 1, text: 'Cher' }, { cmd: 'roster_remove' },
    { cmd: 'roster_remove_class', class: 'all' }, { cmd: 'roster_remove_class', class: [1] },
  ]) assert.ok(checkCommand(bad).error, JSON.stringify(bad));
});

test('demo: add students to the list, delete one, delete a class', () => {
  const sim = createSim({ random: seeded(5), t0: 1000 });
  const listed = () => [...sim.state().players, ...sim.state().not_online];
  const before = listed().length;
  const r = sim.handle('/api/command', { cmd: 'roster_import', class: 2, text: 'Ann Lee 9\nBo Park' });
  assert.equal(r.status, 200);
  assert.ok(sim.state().results.some((x) => x.id === r.data.id && x.ok));
  assert.equal(listed().length, before + 2);
  sim.handle('/api/command', { cmd: 'roster_remove', name: 'AnnL' });
  assert.equal(listed().length, before + 1);
  sim.handle('/api/command', { cmd: 'roster_remove_class', class: 2 });
  assert.ok(listed().every((s) => s.class !== 2));
});

test('the server owner signs in with their game password, once they have an account', async () => {
  const { DatabaseSync } = await import('node:sqlite');
  const world = fs.mkdtempSync(path.join(os.tmpdir(), 'dash-world-'));
  assert.ok(!isTeacher(world, 'teacher', 'teacher'), 'no account file yet');
  const db = new DatabaseSync(path.join(world, 'auth.sqlite'));
  db.exec('CREATE TABLE auth (id INTEGER PRIMARY KEY, name TEXT, password TEXT); CREATE TABLE user_privileges (id INTEGER, privilege TEXT)');
  const add = db.prepare('INSERT INTO auth (name, password) VALUES (?, ?)');
  add.run('teacher', passwordEntry('teacher', 'our secret'));
  add.run('EricB', passwordEntry('EricB', 'student pw'));
  db.close();
  assert.ok(isTeacher(world, 'teacher', 'teacher'));
  assert.ok(!isTeacher(world, 'teacher'), 'without an owner, only the roster and privileges count');
  assert.ok(!isTeacher(world, 'EricB', 'teacher'));
  assert.equal(teacherWithPassword(world, 'our secret', 'teacher'), 'teacher');
  assert.equal(teacherWithPassword(world, 'student pw', 'teacher'), null);
  assert.equal(teacherWithPassword(world, '', 'teacher'), null);
  assert.ok(checkTeacherLogin(world, 'teacher', 'our secret', 'teacher'));
  assert.ok(!checkTeacherLogin(world, 'EricB', 'student pw', 'teacher'));
  // a teacher added to the list is one only once they have joined and have an account
  fs.writeFileSync(path.join(world, 'roster.txt'), 'MrSmith t\n');
  assert.ok(!isTeacher(world, 'MrSmith', 'teacher'));
  fs.rmSync(world, { recursive: true, force: true });
});

test('class list: a name already in its game form is taken as it is', () => {
  const { students, skipped } = parseClassList('EricB 7\nMariaCr\nAnn Lee\nAnnL 4\nprince 2\nPrince');
  assert.deepEqual(students, [{ name: 'EricB', computer: 7 }, { name: 'MariaCr' }, { name: 'AnnL' }]);
  assert.equal(skipped.length, 3);
  assert.match(skipped[0], /already AnnL/);
  assert.match(skipped[1], /last name/);
});
