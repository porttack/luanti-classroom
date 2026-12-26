// Run:  node --test tools/dashboard/test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkCommand } from './commands.mjs';
import { hashPassword, checkPassword, Sessions, FailureLimit } from './auth.mjs';

test('commands: good ones pass, with only the fields they need', () => {
  assert.deepEqual(checkCommand({ cmd: 'pause', name: 'Test1', junk: 1 }).cmd, { cmd: 'pause', name: 'Test1' });
  assert.deepEqual(checkCommand({ cmd: 'pause_class', class: 3 }).cmd, { cmd: 'pause_class', class: 3 });
  assert.deepEqual(checkCommand({ cmd: 'resume_class', class: 'all' }).cmd, { cmd: 'resume_class', class: 'all' });
  assert.equal(checkCommand({ cmd: 'say', text: '  hello\u0007 there ' }).cmd.text, 'hello  there');
  assert.deepEqual(checkCommand({ cmd: 'reset_password', name: 'Test1' }).cmd, { cmd: 'reset_password', name: 'Test1' });
  assert.deepEqual(checkCommand({ cmd: 'allow', name: 'Test1' }).cmd, { cmd: 'allow', name: 'Test1' });
  assert.deepEqual(checkCommand({ cmd: 'block_class', class: 'all' }).cmd, { cmd: 'block_class', class: 'all' });
  assert.deepEqual(checkCommand({ cmd: 'allow_class', class: [3, 1, 3] }).cmd, { cmd: 'allow_class', class: [1, 3] });
  assert.deepEqual(checkCommand({ cmd: 'block_offline_class', class: [0] }).cmd, { cmd: 'block_offline_class', class: [0] });
});

test('commands: bad ones are refused', () => {
  for (const bad of [
    null, 'x', {}, { cmd: 'rm' }, { cmd: 'kick' }, { cmd: 'reset_password' }, { cmd: 'reset_password', name: '../x' }, { cmd: 'kick', name: 'a b' }, { cmd: 'kick', name: '../x' },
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
