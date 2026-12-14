import fs from 'node:fs';
import path from 'node:path';
import { hostnameOf } from './channels.js';

const FILE = process.env.VISITS_FILE || path.join(process.cwd(), 'data', 'visits.jsonl');
export const MAX_BYTES = 256 * 1024;

function safePage(page) {
  const pathname = String(page || '/').slice(0, 160);
  if (!pathname.startsWith('/') || pathname.includes('..') || pathname.includes('\\')) return '';
  if (pathname.startsWith('/board') || pathname.startsWith('/api')) return '';
  if (!/^\/[A-Za-z0-9/_-]*$/.test(pathname)) return '';
  return pathname;
}

export function recordVisit({ referrer, page }) {
  const pathname = safePage(page);
  if (!pathname) return false;

  const domain = hostnameOf(referrer).slice(0, 120);
  const line = `${JSON.stringify({ t: Date.now(), domain, page: pathname })}\n`;
  fs.mkdirSync(path.dirname(FILE), { recursive: true });

  let size = 0;
  if (fs.existsSync(FILE)) size = fs.statSync(FILE).size;
  if (size + Buffer.byteLength(line) > MAX_BYTES) return false;

  fs.appendFileSync(FILE, line);
  return true;
}

export function personalVisitsSince(sinceMs) {
  if (!fs.existsSync(FILE)) return [];
  const stat = fs.statSync(FILE);
  const start = Math.max(0, stat.size - MAX_BYTES);
  const fd = fs.openSync(FILE, 'r');
  try {
    const length = stat.size - start;
    const buffer = Buffer.alloc(length);
    fs.readSync(fd, buffer, 0, length, start);
    let text = buffer.toString('utf8');
    if (start > 0) text = text.slice(text.indexOf('\n') + 1);

    const counts = new Map();
    for (const line of text.split('\n')) {
      if (!line) continue;
      let row;
      try {
        row = JSON.parse(line);
      } catch {
        continue;
      }
      if (!row || typeof row.t !== 'number' || row.t < sinceMs) continue;
      const domain = row.domain || '$direct';
      counts.set(domain, (counts.get(domain) || 0) + 1);
    }
    return [...counts.entries()].map(([domain, views]) => ({ domain, views }));
  } finally {
    fs.closeSync(fd);
  }
}
