import test from 'node:test';
import assert from 'node:assert/strict';
import { bearerToken, createAttemptLimiter, tokenMatches } from './auth.js';

test('an unset board token never authorizes', () => {
  assert.equal(tokenMatches(undefined, ''), false);
  assert.equal(tokenMatches('', 'anything'), false);
  assert.equal(tokenMatches('secret', ''), false);
});

test('only the configured token matches', () => {
  assert.equal(tokenMatches('secret', 'secret'), true);
  assert.equal(tokenMatches('secret', 'other'), false);
  assert.equal(bearerToken('Bearer secret'), 'secret');
  assert.equal(bearerToken(''), '');
  assert.equal(bearerToken('Basic secret'), '');
});

test('password guesses stop after the limit', () => {
  const allow = createAttemptLimiter({ limit: 2, windowMs: 60_000 });
  assert.equal(allow('1.2.3.4'), true);
  assert.equal(allow('1.2.3.4'), true);
  assert.equal(allow('1.2.3.4'), false);
  assert.equal(allow('5.6.7.8'), true);
});
