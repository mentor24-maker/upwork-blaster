// The Score Again button's form post (UB-43): signed-in only, one job, and the
// answer names the old and new score in the address the Saved Jobs page reads.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDatabase, runMigrations } from '../lib/db.ts';
import { saveJob } from '../lib/jobs.ts';
import { gate } from '../lib/gate.ts';
import { latestEvaluation } from '../lib/score.ts';
import { createSessionToken, SESSION_COOKIE } from '../lib/session.ts';
import { POST } from '../app/api/score-again/route.ts';

test('Score Again posts only when signed in, refuses a missing job in plain words, and scores a real one', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'ub-score-again-'));
  const keep = { dir: process.env.UB_DATA_DIR, pw: process.env.APP_PASSWORD, secret: process.env.APP_SESSION_SECRET };
  process.env.UB_DATA_DIR = dir;
  process.env.APP_PASSWORD = 'made-up-test-password';
  process.env.APP_SESSION_SECRET = 'made-up-test-secret-for-signing-cookies';
  const restore = (k, v) => (v === undefined ? delete process.env[k] : (process.env[k] = v));
  try {
    const setup = openDatabase(join(dir, 'app.sqlite'));
    runMigrations(setup);
    const job = saveJob(setup, {
      url: 'https://www.upwork.com/jobs/~01scoreagain',
      title: 'Bakery site',
      description: 'We need a small website for a bakery. Next.js preferred.',
      budget: '$1-2k',
      jobType: 'fixed',
      postedAt: null,
      client: null,
      connectsCost: 12,
      extractedAt: null,
      extractionProblem: null,
    });
    setup.close();

    const cookie = `${SESSION_COOKIE}=${createSessionToken({ password: process.env.APP_PASSWORD, secret: process.env.APP_SESSION_SECRET })}`;
    const request = (id, c) => {
      const body = new FormData();
      if (id !== undefined) body.set('id', id);
      return new Request('http://mac-mini.local:4280/api/score-again', { method: 'POST', body, headers: c ? { cookie: c } : {} });
    };
    assert.equal((await POST(request(String(job.id)))).status, 401, 'signed out: refused by the route');
    assert.equal(gate(request(String(job.id)))?.status, 401, 'and by the gate');
    assert.equal((await POST(request(undefined, cookie))).headers.get('location'), '/jobs?error=bad-score');
    assert.equal((await POST(request('abc', cookie))).headers.get('location'), '/jobs?error=bad-score');
    assert.equal((await POST(request('9999', cookie))).headers.get('location'), '/jobs?error=not-found');

    const res = await POST(request(String(job.id), cookie));
    assert.equal(res.status, 303);
    assert.match(res.headers.get('location'), new RegExp(`^/jobs\\?scored=${job.id}&was=none&now=\\d+#job-${job.id}$`));
    const db = openDatabase(join(dir, 'app.sqlite'));
    assert.ok(latestEvaluation(db, job.id), 'the job now has a score');
    db.close();
  } finally {
    restore('UB_DATA_DIR', keep.dir);
    restore('APP_PASSWORD', keep.pw);
    restore('APP_SESSION_SECRET', keep.secret);
    rmSync(dir, { recursive: true, force: true });
  }
});
