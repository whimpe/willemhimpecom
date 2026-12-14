import assert from 'node:assert/strict';
import test from 'node:test';
import { openPayload, readCookie, sessionValid, signPayload } from './session.js';

test('a signed session works without server memory', () => {
  process.env.BOARD_ACCESS_TOKEN = 'secret';
  const token = signPayload({ exp: Date.now() + 60_000 });
  assert.equal(sessionValid(token), true);
  assert.equal(sessionValid(`${token}x`), false);
  assert.equal(openPayload('not-a-token'), null);
});

test('a broken cookie does not throw', () => {
  const req = { headers: { cookie: 'build_agents=%E0%A4%A' } };
  assert.equal(readCookie(req), '');
});
