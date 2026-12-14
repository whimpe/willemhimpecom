import crypto from 'node:crypto';

const COOKIE = 'build_agents';
const MAX_AGE_MS = 12 * 60 * 60 * 1000;

function secret() {
  return process.env.BOARD_ACCESS_TOKEN || '';
}

export function signPayload(payload) {
  const key = secret();
  if (!key) return '';
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto.createHmac('sha256', key).update(body).digest('base64url');
  return `${body}.${signature}`;
}

export function openPayload(token) {
  const key = secret();
  if (!key || typeof token !== 'string' || !token.includes('.')) return null;
  const splitAt = token.lastIndexOf('.');
  const body = token.slice(0, splitAt);
  const signature = token.slice(splitAt + 1);
  const expected = crypto.createHmac('sha256', key).update(body).digest('base64url');
  const left = Buffer.from(signature);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !crypto.timingSafeEqual(left, right)) return null;
  try {
    return JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
}

export function readCookie(req, name = COOKIE) {
  try {
    const raw = req.headers?.cookie || '';
    for (const part of raw.split(';')) {
      const eq = part.indexOf('=');
      if (eq === -1) continue;
      if (part.slice(0, eq).trim() !== name) continue;
      return decodeURIComponent(part.slice(eq + 1).trim());
    }
  } catch {
    return '';
  }
  return '';
}

export function writeCookie(res, name, value, maxAgeSeconds) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.append(
    'Set-Cookie',
    `${name}=${encodeURIComponent(value)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAgeSeconds}${secure}`,
  );
}

export function clearCookie(res, name) {
  writeCookie(res, name, '', 0);
}

export function issueSession(res) {
  const token = signPayload({ kind: 'session', exp: Date.now() + MAX_AGE_MS });
  writeCookie(res, COOKIE, token, MAX_AGE_MS / 1000);
}

export function sessionValid(token) {
  const payload = openPayload(token);
  return Boolean(
    payload &&
    payload.kind === 'session' &&
    typeof payload.exp === 'number' &&
    payload.exp > Date.now(),
  );
}
