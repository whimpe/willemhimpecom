import crypto from 'node:crypto';

export function tokenMatches(expected, provided) {
  if (!expected || !provided) return false;
  const a = crypto.createHash('sha256').update(String(expected)).digest();
  const b = crypto.createHash('sha256').update(String(provided)).digest();
  return crypto.timingSafeEqual(a, b);
}

export function bearerToken(header) {
  const value = String(header || '');
  return value.startsWith('Bearer ') ? value.slice(7) : '';
}

export function createAttemptLimiter({ limit = 8, windowMs = 60_000 } = {}) {
  const hits = new Map();
  return function allow(key) {
    const now = Date.now();
    const recent = (hits.get(key) || []).filter((time) => now - time < windowMs);
    if (recent.length >= limit) {
      hits.set(key, recent);
      return false;
    }
    recent.push(now);
    hits.set(key, recent);
    return true;
  };
}
