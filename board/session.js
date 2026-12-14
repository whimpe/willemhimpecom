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

export function cookieSecure(req) {
  const proto = String(req?.headers?.['x-forwarded-proto'] || '').split(',')[0].trim();
  if (proto === 'https') return true;
  const host = String(req?.headers?.host || '').split(':')[0];
  return host !== 'localhost' && host !== '127.0.0.1';
}

export function writeCookie(res, name, value, maxAgeSeconds, req) {
  const secure = cookieSecure(req) ? '; Secure' : '';
  res.append(
    'Set-Cookie',
    `${name}=${encodeURIComponent(value)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAgeSeconds}${secure}`,
  );
}

export function clearCookie(res, name, req) {
  writeCookie(res, name, '', 0, req);
}

export function issueSession(req, res) {
  const token = signPayload({ kind: 'session', exp: Date.now() + MAX_AGE_MS });
  writeCookie(res, COOKIE, token, MAX_AGE_MS / 1000, req);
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
