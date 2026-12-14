import assert from 'node:assert/strict';
import test from 'node:test';
import { cookieSecure, openPayload, readCookie, sessionValid, signPayload } from './session.js';

test('a signed session works without server memory', () => {
  process.env.BOARD_ACCESS_TOKEN = 'secret';
  const token = signPayload({ kind: 'session', exp: Date.now() + 60_000 });
  assert.equal(sessionValid(token), true);
  assert.equal(sessionValid(`${token}x`), false);
  assert.equal(openPayload('not-a-token'), null);
});

test('a challenge cookie is not a session', () => {
  process.env.BOARD_ACCESS_TOKEN = 'secret';
  const challenge = signPayload({ kind: 'challenge', challenge: 'abc', exp: Date.now() + 60_000 });
  assert.equal(sessionValid(challenge), false);
});

test('https requests mark the cookie Secure even without NODE_ENV', () => {
  assert.equal(cookieSecure({ headers: { 'x-forwarded-proto': 'https', host: 'willemhimpe.com' } }), true);
  assert.equal(cookieSecure({ headers: { host: '127.0.0.1:3000' } }), false);
});

test('a broken cookie does not throw', () => {
  const req = { headers: { cookie: 'build_agents=%E0%A4%A' } };
  assert.equal(readCookie(req), '');
});
