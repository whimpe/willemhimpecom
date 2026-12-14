import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { sendBoard, unlockBoard } from './http.js';

process.env.BOARD_ACCESS_TOKEN = 'live-board-secret';

function mockResponse() {
  const headers = {};
  return {
    statusCode: 200,
    headersSent: false,
    headers,
    body: null,
    setHeader(name, value) {
      headers[name.toLowerCase()] = value;
    },
    getHeader(name) {
      return headers[name.toLowerCase()];
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.headersSent = true;
      this.body = body;
      return this;
    },
    end() {
      this.headersSent = true;
    },
  };
}

function mockRequest({ method = 'GET', headers = {}, body } = {}) {
  const req = new EventEmitter();
  req.method = method;
  req.headers = headers;
  req.body = body;
  return req;
}

test('a visit without a password stays closed', async () => {
  const req = mockRequest({
    headers: { 'x-forwarded-for': '203.0.113.10', 'x-forwarded-proto': 'https', host: 'www.willemhimpe.com' },
  });
  const res = mockResponse();
  await sendBoard(req, res);
  assert.equal(res.statusCode, 401);
  assert.equal(res.body.error, 'Unauthorized');
  assert.equal(res.headers['cache-control'], undefined);
});

test('the right password opens the board on a plain request', async () => {
  const req = mockRequest({
    method: 'POST',
    headers: { 'x-forwarded-for': '203.0.113.11', 'x-forwarded-proto': 'https', host: 'www.willemhimpe.com' },
    body: { password: 'live-board-secret' },
  });
  const res = mockResponse();
  await unlockBoard(req, res);
  assert.equal(res.statusCode, 200);
  assert.equal(typeof res.body.connection, 'object');
  assert.match(String(res.headers['set-cookie']), /build_agents=/);
});

test('wrong passwords share the attempt limit', async () => {
  const headers = { 'x-forwarded-for': '203.0.113.12' };
  let last;
  for (let attempt = 0; attempt < 9; attempt += 1) {
    const req = mockRequest({ method: 'POST', headers, body: { password: 'nope' } });
    const res = mockResponse();
    await unlockBoard(req, res);
    last = res;
  }
  assert.equal(last.statusCode, 429);
});
