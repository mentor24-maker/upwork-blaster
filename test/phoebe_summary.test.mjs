// Phoebe's read-only key (UB-31): one GET route opened by her own key, the
// key opens nothing else, the route writes nothing, shows the real data even
// in Demo mode, and the key never reaches a log, the activity page or the
// export. Every job here is made up; no test calls the real AI.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { databasePath, demoDatabasePath, openDatabase, REPO_DIR, runMigrations } from '../lib/db.ts';
import { saveJob } from '../lib/jobs.ts';
import { DEFAULT_SETTINGS, savePreferences } from '../lib/preferences.ts';
import { scoreJob } from '../lib/score.ts';
import { recordDecision } from '../lib/inbox.ts';
import { answerQuestion, DRAFT_MODEL, getProposal, openProposal } from '../lib/draft.ts';
import { approve, fingerprintOf } from '../lib/approval.ts';
import { markSent } from '../lib/sent.ts';
import { moveJob, setNextAction } from '../lib/pipeline.ts';
import { exportText } from '../lib/export.ts';
import { listActivity, scrubSecrets, HIDDEN } from '../lib/activity.ts';
import { setMode } from '../lib/mode.ts';
import { gate } from '../lib/gate.ts';
import { bearerKey, hasReadKey, MIN_READ_KEY_LENGTH, PHOEBE_SUMMARY_PATH, readKeyConfig } from '../lib/readKey.ts';
import { buildPhoebeSummary, openRealDatabaseReadOnly } from '../lib/phoebeSummary.ts';
import { createSessionToken, SESSION_COOKIE } from '../lib/session.ts';
import { GET as getSummary } from '../app/api/phoebe/summary/route.ts';

const READ_KEY = 'made-up-phoebe-read-key-for-tests-0123456789abcdef';
const FAKE_PASSWORD = 'made-up-phoebe-test-password';
const FAKE_SECRET = 'made-up-phoebe-test-secret-for-signing-cookies';
const FAKE_AI_KEY = 'sk-ant-made-up-phoebe-test-key-4242';
const BASE = 'http://mac-mini.local:4280';

function fakeModel(text) {
  return {
    getKey: () => FAKE_AI_KEY,
    fetchImpl: async () =>
      new Response(
        JSON.stringify({ model: DRAFT_MODEL, stop_reason: 'end_turn', content: [{ type: 'text', text }], usage: { input_tokens: 900, output_tokens: 250 } }),
        { status: 200 },
      ),
  };
}

let jobCount = 0;
function addJob(db, title, description = 'We need a sales dashboard in Next.js.') {
  jobCount += 1;
  const saved = saveJob(db, {
    url: `https://www.upwork.com/jobs/~01phoebe${String(jobCount).padStart(6, '0')}`,
    title,
    description,
    budget: '$2,000',
    jobType: 'fixed',
    postedAt: null,
    client: null,
    connectsCost: null,
  });
  assert.ok(saved.ok, title);
  assert.ok(scoreJob(db, saved.id), `${title} scored`);
  return saved.id;
}

/**
 * A database with one of everything Phoebe reads: an undecided job, one to
 * revisit, a passed one, a pursued one with a draft not yet approved, and a
 * pursued one sent and moved to Replied with a next action.
 */
async function realDb(path) {
  const db = openDatabase(path);
  runMigrations(db);
  savePreferences(db, { ...DEFAULT_SETTINGS, themes: ['Dashboards'], requiredTech: ['Next.js'], exclusions: [] });
  const undecided = addJob(db, 'Real undecided job');
  const revisit = addJob(db, 'Real revisit job');
  assert.ok(recordDecision(db, revisit, 'revisit'));
  const passed = addJob(db, 'Real passed job');
  assert.ok(recordDecision(db, passed, 'pass'));

  const drafting = addJob(db, 'Real job with a draft');
  assert.ok(recordDecision(db, drafting, 'pursue'));
  const draft = await openProposal(db, drafting, fakeModel('Hello, here is my draft.'));

  const sentJob = addJob(db, 'Real sent job', 'We need a dashboard.\n\nScreening questions:\n1. How soon can you start?');
  assert.ok(recordDecision(db, sentJob, 'pursue'));
  const opened = await openProposal(db, sentJob, fakeModel('Hello, I would build it.'));
  for (const q of opened.questions) assert.ok(answerQuestion(db, opened.id, q.id, 'Next Monday.'));
  const p = getProposal(db, opened.id);
  assert.equal(approve(db, p.id, fingerprintOf(p)).ok, true);
  assert.equal(markSent(db, p.id, fingerprintOf(getProposal(db, p.id))).ok, true);
  assert.equal(moveJob(db, p.id, 'replied').ok, true);
  assert.equal(setNextAction(db, p.id, 'Call Tuesday 10am').ok, true);
  return { db, undecided, revisit, passed, drafting, draftId: draft.id, sentJob, sentId: p.id };
}

/** A data folder holding the real database (closed), with the env the app reads. */
async function withApp(fn, { key = READ_KEY } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'ub-phoebe-test-'));
  const names = ['UB_DATA_DIR', 'APP_PASSWORD', 'APP_SESSION_SECRET', 'ANTHROPIC_API_KEY', 'UPWORK_BLASTER_READ_KEY'];
  const saved = Object.fromEntries(names.map((k) => [k, process.env[k]]));
  process.env.UB_DATA_DIR = dir;
  process.env.APP_PASSWORD = FAKE_PASSWORD;
  process.env.APP_SESSION_SECRET = FAKE_SECRET;
  process.env.ANTHROPIC_API_KEY = FAKE_AI_KEY;
  if (key === null) delete process.env.UPWORK_BLASTER_READ_KEY;
  else process.env.UPWORK_BLASTER_READ_KEY = key;
  try {
    const made = await realDb(join(dir, 'app.sqlite'));
    made.db.close();
    return await fn({ dir, ...made });
  } finally {
    for (const k of names) saved[k] === undefined ? delete process.env[k] : (process.env[k] = saved[k]);
    rmSync(dir, { recursive: true, force: true });
  }
}

const ask = (path = PHOEBE_SUMMARY_PATH, { method = 'GET', key, cookie, headers = {} } = {}) =>
  new Request(`${BASE}${path}`, {
    method,
    headers: { ...headers, ...(key !== undefined ? { authorization: `Bearer ${key}` } : {}), ...(cookie ? { cookie } : {}) },
  });

/** A hash of every file in the folder, to show nothing in it changed. */
function folderHash(dir) {
  const h = createHash('sha256');
  for (const name of readdirSync(dir).sort()) {
    // SQLite's shared-memory index is rebuilt by any reader, and a reader may
    // leave an empty write-ahead file: neither holds data.
    if (name.endsWith('-shm')) continue;
    if (name.endsWith('-wal') && readFileSync(join(dir, name)).length === 0) continue;
    h.update(name).update(readFileSync(join(dir, name)));
  }
  return h.digest('hex');
}

// ---------------------------------------------------------------- the key

test('the key is read from UPWORK_BLASTER_READ_KEY, and a missing or short one counts as not set up', () => {
  assert.equal(readKeyConfig({}), null);
  assert.equal(readKeyConfig({ UPWORK_BLASTER_READ_KEY: '' }), null);
  assert.equal(readKeyConfig({ UPWORK_BLASTER_READ_KEY: 'x'.repeat(MIN_READ_KEY_LENGTH - 1) }), null);
  assert.equal(readKeyConfig({ UPWORK_BLASTER_READ_KEY: READ_KEY }), READ_KEY);
});

test('only an Authorization: Bearer header carries the key, never the address', () => {
  assert.equal(bearerKey(ask(undefined, { key: READ_KEY })), READ_KEY);
  assert.equal(bearerKey(ask(undefined, { headers: { authorization: `bearer ${READ_KEY}` } })), READ_KEY);
  assert.equal(bearerKey(ask(undefined, { headers: { authorization: `Basic ${READ_KEY}` } })), undefined);
  assert.equal(bearerKey(ask(undefined, { headers: { authorization: `Bearer ${READ_KEY} extra` } })), undefined);
  const env = { UPWORK_BLASTER_READ_KEY: READ_KEY };
  assert.equal(hasReadKey(ask(`${PHOEBE_SUMMARY_PATH}?key=${READ_KEY}`), env), false);
  assert.equal(hasReadKey(ask(undefined, { key: READ_KEY }), env), true);
  assert.equal(hasReadKey(ask(undefined, { key: `${READ_KEY}x` }), env), false);
  assert.equal(hasReadKey(ask(undefined, { key: READ_KEY }), {}), false, 'no key set up: nobody gets in');
});

// ---------------------------------------------------------------- the gate

test('the gate lets a GET with the right key through to Phoebe’s route, and refuses it with an empty 401 otherwise', async () => {
  const env = { UPWORK_BLASTER_READ_KEY: READ_KEY, APP_PASSWORD: FAKE_PASSWORD, APP_SESSION_SECRET: FAKE_SECRET };
  assert.equal(gate(ask(undefined, { key: READ_KEY }), env), undefined);
  for (const [why, req, e] of [
    ['no key', ask(), env],
    ['a wrong key', ask(undefined, { key: 'wrong-key-wrong-key-wrong-key-wrong' }), env],
    ['no key set up', ask(undefined, { key: READ_KEY }), { ...env, UPWORK_BLASTER_READ_KEY: undefined }],
  ]) {
    const res = gate(req, e);
    assert.equal(res?.status, 401, `${why}: 401, never the sign-in redirect`);
    assert.equal(await res.text(), '', `${why}: empty body`);
  }
});

test('the key opens nothing else: other methods on the route, server actions, and every other page and route still need the sign-in', () => {
  const env = { UPWORK_BLASTER_READ_KEY: READ_KEY, APP_PASSWORD: FAKE_PASSWORD, APP_SESSION_SECRET: FAKE_SECRET };
  for (const method of ['HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']) {
    assert.equal(gate(ask(undefined, { method, key: READ_KEY }), env)?.status, 401, `${method} with the key`);
  }
  assert.equal(gate(ask(undefined, { key: READ_KEY, headers: { 'next-action': 'abc123' } }), env)?.status, 401, 'a server action with the key');
  for (const path of ['/', '/inbox', '/jobs', '/pipeline', '/activity', '/api/export', '/api/phoebe', '/api/phoebe/summary/x', '/api/phoebe/summaryx', '/proposals/1/review']) {
    const got = gate(ask(path, { key: READ_KEY }), env);
    assert.notEqual(got, undefined, `GET ${path} with the key is still gated`);
    assert.ok([307, 401].includes(got.status), `GET ${path}: sent to sign-in or refused`);
    assert.equal(gate(ask(path, { method: 'POST', key: READ_KEY }), env)?.status, 401, `POST ${path} with the key`);
  }
  // Dane, signed in, still reaches everything as before.
  const cookie = `${SESSION_COOKIE}=${createSessionToken({ password: FAKE_PASSWORD, secret: FAKE_SECRET })}`;
  assert.equal(gate(ask('/inbox', { cookie }), env), undefined);
});

// ---------------------------------------------------------------- the route

test('with the right key the route answers 200 with the four lists, each item with an id, title, date and page', async () => {
  await withApp(async ({ undecided, revisit, passed, draftId, sentId, drafting, sentJob }) => {
    const res = getSummary(ask(undefined, { key: READ_KEY }));
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('content-type'), 'application/json');
    assert.equal(res.headers.get('cache-control'), 'no-store');
    const out = JSON.parse(await res.text());
    assert.equal(out.app, 'Upwork Blaster');
    assert.deepEqual(Object.keys(out), ['app', 'generatedAt', 'waitingForDecision', 'waitingForApproval', 'sent', 'nextActions']);

    const jobIds = out.waitingForDecision.map((j) => j.id).sort();
    assert.deepEqual(jobIds, [`job-${undecided}`, `job-${revisit}`].sort(), 'undecided and revisit-later; not passed or pursued');
    assert.ok(!jobIds.includes(`job-${passed}`) && !jobIds.includes(`job-${drafting}`) && !jobIds.includes(`job-${sentJob}`));
    const rev = out.waitingForDecision.find((j) => j.id === `job-${revisit}`);
    assert.equal(rev.decision, 'revisit');
    assert.equal(rev.path, `/inbox#job-${revisit}`);
    assert.equal(out.waitingForDecision.find((j) => j.id === `job-${undecided}`).decision, null);

    assert.deepEqual(out.waitingForApproval.map((p) => p.id), [`proposal-${draftId}`], 'the unapproved draft; not the sent one');
    assert.equal(out.waitingForApproval[0].title, 'Real job with a draft');
    assert.equal(out.waitingForApproval[0].path, `/proposals/${draftId}/review`);
    assert.equal(out.waitingForApproval[0].approval, 'none');

    assert.deepEqual(out.sent.map((s) => [s.id, s.title, s.status]), [[`proposal-${sentId}`, 'Real sent job', 'replied']]);
    assert.equal(out.sent[0].path, `/pipeline#job-${sentId}`);

    assert.equal(out.nextActions.length, 1);
    assert.equal(out.nextActions[0].id, `proposal-${sentId}`);
    assert.equal(out.nextActions[0].nextAction, 'Call Tuesday 10am');
    assert.equal(out.nextActions[0].due, null, 'the app keeps no due date yet');

    for (const item of [...out.waitingForDecision, ...out.waitingForApproval, ...out.sent, ...out.nextActions]) {
      assert.match(item.id, /^(job|proposal)-\d+$/);
      assert.equal(typeof item.title, 'string');
      assert.ok(!Number.isNaN(Date.parse(item.date)), `${item.id}: a date`);
      assert.match(item.path, /^\/(inbox|proposals|pipeline)/);
    }
  });
});

test('no key, a wrong key, or no key set up gets an empty 401 from the route itself, even for Dane signed in', async () => {
  const cookie = `${SESSION_COOKIE}=${createSessionToken({ password: FAKE_PASSWORD, secret: FAKE_SECRET })}`;
  await withApp(async () => {
    for (const [why, req] of [
      ['no key', ask()],
      ['no key, signed in', ask(undefined, { cookie })],
      ['a wrong key', ask(undefined, { key: 'wrong-key-wrong-key-wrong-key-wrong' })],
      ['a HEAD with the key', ask(undefined, { method: 'HEAD', key: READ_KEY })],
    ]) {
      const res = getSummary(req);
      assert.equal(res.status, 401, why);
      assert.equal(await res.text(), '', `${why}: empty body`);
    }
  });
  await withApp(
    async () => {
      const res = getSummary(ask(undefined, { key: READ_KEY }));
      assert.equal(res.status, 401, 'no key set up');
    },
    { key: null },
  );
});

test('the route writes nothing to the database: no file changes, no activity line, and its connection refuses writes', async () => {
  await withApp(async ({ dir }) => {
    const before = folderHash(dir);
    const db = openDatabase(join(dir, 'app.sqlite'));
    const activityBefore = db.prepare('SELECT COUNT(*) AS c FROM activity_event').get().c;
    db.close();
    for (let i = 0; i < 3; i++) assert.equal(getSummary(ask(undefined, { key: READ_KEY })).status, 200);
    assert.equal(getSummary(ask()).status, 401);
    assert.equal(folderHash(dir), before, 'every file in the data folder is byte for byte the same');
    const after = openDatabase(join(dir, 'app.sqlite'));
    assert.equal(after.prepare('SELECT COUNT(*) AS c FROM activity_event').get().c, activityBefore);
    after.close();

    const ro = openRealDatabaseReadOnly();
    assert.throws(() => ro.exec("INSERT INTO decision (opportunity_id, decision) VALUES (1, 'pass')"), /readonly/);
    ro.close();
  });
});

test('Demo mode does not change what Phoebe reads: always the real database', async () => {
  await withApp(async () => {
    const demo = openDatabase(demoDatabasePath());
    runMigrations(demo);
    savePreferences(demo, { ...DEFAULT_SETTINGS, themes: ['Dashboards'], requiredTech: ['Next.js'], exclusions: [] });
    addJob(demo, 'Made-up demo job');
    demo.close();
    setMode('demo');
    const out = JSON.parse(await getSummary(ask(undefined, { key: READ_KEY })).text());
    const titles = out.waitingForDecision.map((j) => j.title);
    assert.ok(titles.includes('Real undecided job'), 'the real job is there');
    assert.ok(!titles.includes('Made-up demo job'), 'the demo job is not');
    assert.notEqual(databasePath(), demoDatabasePath());
  });
});

test('no real database yet: 503, and none is created', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'ub-phoebe-empty-'));
  const saved = { d: process.env.UB_DATA_DIR, k: process.env.UPWORK_BLASTER_READ_KEY };
  process.env.UB_DATA_DIR = dir;
  process.env.UPWORK_BLASTER_READ_KEY = READ_KEY;
  try {
    assert.equal(getSummary(ask(undefined, { key: READ_KEY })).status, 503);
    assert.deepEqual(readdirSync(dir), []);
  } finally {
    saved.d === undefined ? delete process.env.UB_DATA_DIR : (process.env.UB_DATA_DIR = saved.d);
    saved.k === undefined ? delete process.env.UPWORK_BLASTER_READ_KEY : (process.env.UPWORK_BLASTER_READ_KEY = saved.k);
    rmSync(dir, { recursive: true, force: true });
  }
});

// ---------------------------------------------------------------- no leaks

test('the key never appears in a log, the activity page or the export', async () => {
  await withApp(async ({ dir }) => {
    const said = [];
    const original = { log: console.log, error: console.error, warn: console.warn, info: console.info };
    for (const k of Object.keys(original)) console[k] = (...args) => said.push(args.map(String).join(' '));
    let body;
    try {
      body = await getSummary(ask(undefined, { key: READ_KEY })).text();
      await getSummary(ask(undefined, { key: 'wrong-key-wrong-key-wrong-key-wrong' })).text();
    } finally {
      Object.assign(console, original);
    }
    assert.ok(!said.join('\n').includes(READ_KEY), 'nothing the route logged holds the key');
    assert.ok(!body.includes(READ_KEY), 'the answer does not hold the key');

    const db = openDatabase(join(dir, 'app.sqlite'));
    assert.ok(!JSON.stringify(listActivity(db)).includes(READ_KEY), 'no activity line holds it');
    assert.ok(!exportText(db).includes(READ_KEY), 'the export does not hold it');
    db.close();

    // Even a job title that happened to contain it would be hidden in a log line.
    assert.equal(scrubSecrets(`a title with ${READ_KEY} in it`), `a title with ${HIDDEN} in it`);
  });
});

test('the route and its answer are documented for Phoebe', () => {
  const doc = readFileSync(join(REPO_DIR, 'docs/phoebe-read-key.md'), 'utf8');
  for (const word of [PHOEBE_SUMMARY_PATH, 'UPWORK_BLASTER_READ_KEY', 'Authorization: Bearer', 'waitingForDecision', 'waitingForApproval', 'sent', 'nextActions', '401']) {
    assert.ok(doc.includes(word), `the doc mentions ${word}`);
  }
});

test('buildPhoebeSummary reads one in-memory database without writing to it', async () => {
  const db = openDatabase(':memory:');
  runMigrations(db);
  const out = buildPhoebeSummary(db, new Date('2026-12-11T18:00:00Z'));
  assert.equal(out.generatedAt, '2026-12-11T18:00:00.000Z');
  assert.deepEqual([out.waitingForDecision, out.waitingForApproval, out.sent, out.nextActions], [[], [], [], []]);
});
