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
