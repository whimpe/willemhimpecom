import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

const file = path.join(os.tmpdir(), `visits-${process.pid}.jsonl`);
process.env.VISITS_FILE = file;

test('the visit log stops at the byte cap and a read stays within it', async () => {
  const { MAX_BYTES, personalVisitsSince, recordVisit } = await import('./visits.js');
  fs.writeFileSync(file, `${JSON.stringify({ t: Date.now(), domain: 'linkedin.com', page: '/' })}\n`);

  assert.equal(recordVisit({ referrer: 'https://www.linkedin.com/in/x', page: '/' }), true);
  assert.equal(recordVisit({ referrer: 'https://evil.example', page: '/../secret' }), false);
  assert.equal(personalVisitsSince(0).find((row) => row.domain === 'linkedin.com').views, 2);

  fs.writeFileSync(file, 'x'.repeat(MAX_BYTES));
  assert.equal(recordVisit({ referrer: 'https://linkedin.com', page: '/' }), false);
  assert.ok(fs.statSync(file).size <= MAX_BYTES);
  fs.rmSync(file, { force: true });
});
