import { bearerToken, createAttemptLimiter, tokenMatches } from './auth.js';
import { boardPayload } from './payload.js';
import {
  authenticationOptions,
  authenticationVerify,
  passkeyRegistered,
  registrationOptions,
  registrationVerify,
} from './passkey.js';
import { issueSession, readCookie, sessionValid } from './session.js';

const BODY_LIMIT = 20_000;
const allowUnlock = createAttemptLimiter({ limit: 8, windowMs: 60_000 });

function clientAddress(req) {
  return req.ip || 'unknown';
}

function openBoard(req, res) {
  if (sessionValid(readCookie(req))) return true;
  const presented = bearerToken(req.get('authorization'));
  if (tokenMatches(process.env.BOARD_ACCESS_TOKEN, presented)) return true;
  if (presented && !allowUnlock(clientAddress(req))) {
    res.status(429).json({ error: 'Too many attempts' });
    return false;
  }
  res.status(401).json({ error: 'Unauthorized', passkey: passkeyRegistered(req) });
  return false;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    if (req.method === 'GET' || req.method === 'HEAD') return resolve({});
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > BODY_LIMIT) {
        reject(Object.assign(new Error('Body too large'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        resolve({});
      }
    });
    req.on('error', reject);
  });
}

export async function prepare(req, res) {
  if (typeof req.get !== 'function') {
    req.get = (name) => {
      const value = req.headers?.[String(name).toLowerCase()];
      return Array.isArray(value) ? value[0] : value;
    };
  }
  if (!req.protocol) {
    const forwarded = req.get('x-forwarded-proto');
    req.protocol = forwarded ? String(forwarded).split(',')[0].trim() : 'https';
  }
  if (!req.ip) {
    const forwarded = req.get('x-forwarded-for');
    req.ip = forwarded ? String(forwarded).split(',')[0].trim() : 'unknown';
  }
  if (typeof res.status !== 'function') {
    res.status = (code) => {
      res.statusCode = code;
      return res;
    };
  }
  if (typeof res.json !== 'function') {
    res.json = (body) => {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify(body));
      return res;
    };
  }
  if (typeof res.set !== 'function') {
    res.set = (field, value) => {
      res.setHeader(field, value);
      return res;
    };
  }
  if (typeof res.append !== 'function') {
    res.append = (field, value) => {
      const current = res.getHeader(field);
      if (current === undefined) res.setHeader(field, value);
      else if (Array.isArray(current)) res.setHeader(field, current.concat(value));
      else res.setHeader(field, [current, value]);
    };
  }

  if (typeof req.body === 'string') {
    try {
      req.body = req.body ? JSON.parse(req.body) : {};
    } catch {
      req.body = {};
    }
  } else if (req.body === undefined || req.body === '') {
    const length = Number(req.get('content-length') || 0);
    if (length > BODY_LIMIT) {
      throw Object.assign(new Error('Body too large'), { status: 413 });
    }
    req.body = await readBody(req);
  }
}

function guarded(handler) {
  return async (req, res) => {
    try {
      await prepare(req, res);
      await handler(req, res);
    } catch (error) {
      console.error(error);
      if (!res.headersSent) {
        const status = error.status === 413 ? 413 : 400;
        res.status(status).json({
          error: status === 413 ? 'Request too large' : 'Request failed',
        });
      }
    }
  };
}

async function sendPayload(req, res) {
  const payload = await boardPayload();
  res.set('Cache-Control', 'no-store');
  res.json({ ...payload, passkey: passkeyRegistered(req) });
}

export const sendBoard = guarded(async (req, res) => {
  if (!openBoard(req, res)) return;
  await sendPayload(req, res);
});

export const unlockBoard = guarded(async (req, res) => {
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!tokenMatches(process.env.BOARD_ACCESS_TOKEN, password)) {
    if (!allowUnlock(clientAddress(req))) {
      return res.status(429).json({ error: 'Too many attempts' });
    }
    return res.status(401).json({ error: 'Unauthorized', passkey: passkeyRegistered(req) });
  }

  issueSession(req, res);
  await sendPayload(req, res);
});

export const passkeyRegisterOptions = guarded(async (req, res) => {
  if (!openBoard(req, res)) return;
  res.json(await registrationOptions(req, res));
});

export const passkeyRegisterVerify = guarded(async (req, res) => {
  if (!openBoard(req, res)) return;
  const ok = await registrationVerify(req, res, req.body);
  if (!ok) return res.status(400).json({ error: 'Face ID was not saved' });
  res.json({ passkey: true });
});

export const passkeyLoginOptions = guarded(async (req, res) => {
  const options = await authenticationOptions(req, res);
  if (!options) return res.status(404).json({ error: 'Face ID is not set up on this site yet' });
  res.json(options);
});

export const passkeyLoginVerify = guarded(async (req, res) => {
  const ok = await authenticationVerify(req, res, req.body);
  if (!ok) return res.status(401).json({ error: 'Face ID did not open the board' });
  issueSession(req, res);
  await sendPayload(req, res);
});
