import crypto from 'node:crypto';

const sessions = new Map();
const COOKIE = 'build_agents';
const MAX_AGE_MS = 12 * 60 * 60 * 1000;

export function issueSession() {
  const id = crypto.randomBytes(32).toString('hex');
  sessions.set(id, Date.now() + MAX_AGE_MS);
  return id;
}

export function sessionValid(id) {
  if (!id || !sessions.has(id)) return false;
  if (sessions.get(id) < Date.now()) {
    sessions.delete(id);
    return false;
  }
  return true;
}

export function readCookie(req, name = COOKIE) {
  const raw = req.headers.cookie || '';
  for (const part of raw.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return decodeURIComponent(rest.join('='));
  }
  return '';
}

export function setSessionCookie(res, id) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.append('Set-Cookie', `${COOKIE}=${id}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${MAX_AGE_MS / 1000}${secure}`);
}
