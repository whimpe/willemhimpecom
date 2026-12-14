import fs from 'node:fs';
import path from 'node:path';
import { hostnameOf } from './channels.js';

const FILE = path.join(process.cwd(), 'data', 'visits.jsonl');
const MAX_LINES = 5000;

export function recordVisit({ referrer, page }) {
  const domain = hostnameOf(referrer).slice(0, 120);
  const pathname = String(page || '/').slice(0, 160);
  if (pathname.startsWith('/board') || pathname.startsWith('/api')) return;

  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.appendFileSync(FILE, `${JSON.stringify({ t: Date.now(), domain, page: pathname })}\n`);
}

export function personalVisitsSince(sinceMs) {
  if (!fs.existsSync(FILE)) return [];
  const lines = fs.readFileSync(FILE, 'utf8').trim().split('\n').filter(Boolean).slice(-MAX_LINES);
  const counts = new Map();

  for (const line of lines) {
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
}
