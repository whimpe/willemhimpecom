import test from 'node:test';
import assert from 'node:assert/strict';
import { bearerToken, tokenMatches } from './auth.js';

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
});
