// What just happened is said once, in one strip (UB-39; Alphire UX 7.1 to 7.4,
// 9.1 to 9.3). The rule is written once, in lib/messages.ts; these tests fail
// when a screen draws a result line of its own, when a message's wording or
// timing changes, when a reload would show an old result again, or when a
// standing fact (an approval's state, "Blocks approval") stops showing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  emptyColumn,
  inboxStrip,
  jobsStrip,
  MESSAGE_SECONDS,
  newJobStrip,
  pipelineStrip,
  portfolioStrip,
  preferencesStrip,
  proposalStrip,
  RESULT_PARAMS,
  reviewStrip,
  signInStrip,
  withoutResult,
} from '../lib/messages.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const filesUnder = (dir) =>
  readdirSync(join(ROOT, dir)).flatMap((n) => {
    const rel = `${dir}/${n}`;
    return statSync(join(ROOT, rel)).isDirectory() ? filesUnder(rel) : /\.tsx$/.test(n) ? [rel] : [];
  });
const screens = filesUnder('app');
const pages = screens.filter((f) => /\/page\.tsx$/.test(f));

// ---- one strip, drawn in one place ----

test('no screen draws a result line of its own: the strip is the only status or alert (Alphire UX 7.1)', () => {
  // A standing fact: an approval's state, who sent it, a flag that blocks approval (drawn as a banner).
  const standing = /data-(approval|sent|flag|mode)=|id="claim-flags"|className="banner /;
  const found = [];
  for (const file of screens) {
    if (file === 'app/message_strip.tsx') continue;
    for (const m of read(file).matchAll(/<[a-zA-Z]+\b[^>]*?\brole="(status|alert)"[^>]*>/gs)) {
      if (!standing.test(m[0])) found.push(`${file}: ${m[0].replace(/\s+/g, ' ').slice(0, 90)}`);
    }
  }
  assert.deepEqual(found, []);
});

test('every screen that reads a result from its address draws it through the strip, once, first', () => {
  const reads = /\b(saved|done|decided|removed|demo)\b[^=\n]*\}\s*=\s*await searchParams|\{[^}]*\b(error)\b[^}]*\}\s*=\s*await searchParams/;
  const withResult = pages.filter((f) => reads.test(read(f)));
  assert.ok(withResult.length >= 9, `found ${withResult.length} screens that read a result`);
  for (const file of withResult) {
    const text = read(file);
    assert.equal(text.match(/<MessageStrip\b/g)?.length, 1, `${file} draws the strip once`);
    assert.match(text, /<main[^>]*>\s*<MessageStrip\b/, `${file}: the strip is the first thing in the page`);
    assert.doesNotMatch(text, /className="error-text"[^>]*>\s*\{(message|problem)\}/, `${file} has a line of its own for an error`);
  }
});

test('an error stays until its × or the next result; a success, information or Save card goes by itself', () => {
  assert.equal(MESSAGE_SECONDS.error, null);
  assert.equal(MESSAGE_SECONDS.success, 4);
  assert.equal(MESSAGE_SECONDS.info, 4);
  assert.equal(MESSAGE_SECONDS.saved, 3);
  const css = read('app/globals.css');
  assert.match(css, /\.message-strip\[data-seconds\]\s*\{[^}]*animation:[^;]*forwards;[^}]*animation-delay:\s*4s/);
  assert.match(css, /\.message-strip\[data-seconds="3"\]\s*\{[^}]*animation-delay:\s*3s/);
  const strip = read('app/message_strip.tsx');
  assert.match(strip, /data-seconds=\{seconds \?\? undefined\}/, 'an error carries no timer');
  assert.match(strip, /message\.kind === 'error' \? \(\s*<button[^>]*onClick=\{\(\) => setOpen\(false\)\}/, 'only an error has a ×');
  assert.match(strip, /role=\{message\.kind === 'error' \? 'alert' : 'status'\}/);
  assert.match(css, /\.message-success\s*\{[^}]*--message-success/);
  assert.match(css, /\.message-error\s*\{[^}]*--message-error/);
  assert.match(css, /\.message-info\s*\{[^}]*--message-info/);
});

test('the message is in the page the server sends, so the strip works with no script', () => {
  const strip = read('app/message_strip.tsx');
  assert.doesNotMatch(strip, /useEffect\([^)]*setOpen|setTimeout/, 'nothing but the page itself decides the text');
  assert.match(strip, /\{message\.text\}/);
  assert.match(strip, /if \(!message \|\| !open\) return null/);
});

// ---- a reload shows nothing ----

test('once a result is shown it is taken out of the address, so a reload or an old address shows nothing', () => {
  assert.equal(withoutResult('http://x/portfolio?saved=4'), '/portfolio');
  assert.equal(withoutResult('/pipeline?done=moved&job=7#job-7'), '/pipeline#job-7', 'the place on the page stays');
  assert.equal(withoutResult('/inbox?decided=3&error=no-workspace'), '/inbox');
  assert.equal(withoutResult('/preferences?error=weights-total&total=90'), '/preferences');
  assert.equal(withoutResult('/proposals/2/versions?a=1&b=2&saved=draft'), '/proposals/2/versions?a=1&b=2', 'a field that is not a result stays');
  assert.equal(withoutResult('/portfolio?removed=1&project=Example'), '/portfolio');
  // Every code the routes put in an address is one the strip clears.
  const routeCodes = new Set();
  for (const f of readdirSync(join(ROOT, 'app/api'), { recursive: true }).filter((n) => /route\.ts$/.test(n))) {
    for (const m of read(`app/api/${f}`).matchAll(/[?&]([a-z]+)=/g)) routeCodes.add(m[1]);
  }
  for (const code of routeCodes) assert.ok(RESULT_PARAMS.includes(code), `?${code}= is cleared once shown`);
  const strip = read('app/message_strip.tsx');
  assert.match(strip, /const clean = withoutResult\(window\.location\.href\)/);
  assert.match(strip, /window\.history\.replaceState\(window\.history\.state, '', clean\)/);
  // Nothing in the address, nothing on the strip.
  assert.equal(jobsStrip({ saved: undefined, demo: undefined, error: undefined }, undefined), null);
  assert.equal(portfolioStrip({ error: undefined, removed: undefined, project: undefined }, undefined), null);
  assert.equal(pipelineStrip({ done: undefined, error: undefined }, undefined), null);
  assert.equal(proposalStrip({ saved: undefined, error: undefined }, undefined), null);
  assert.equal(reviewStrip({ done: undefined, error: undefined }, 'Job'), null);
  assert.equal(inboxStrip({ error: undefined, decided: undefined }, undefined), null);
  assert.equal(preferencesStrip({ error: undefined, total: undefined }, undefined), null);
  assert.equal(newJobStrip(undefined, undefined), null);
});

// ---- wording, screen by screen ----

test('Sign In: a wrong password says what to do', () => {
  assert.deepEqual(signInStrip('wrong', true), { kind: 'error', text: 'That password is not right. Try again.' });
  assert.equal(signInStrip('wrong', false).kind, 'error');
  assert.equal(signInStrip(undefined, true), null);
});

test('Saved Jobs: a save is the small card, and the two faults now show', () => {
  assert.deepEqual(jobsStrip({ saved: '3' }, 'Dashboard build'), { kind: 'saved', text: 'Saved “Dashboard build”.' });
  assert.equal(jobsStrip({ demo: 'loaded' }).kind, 'success');
  // A refused mode switch goes to /jobs?error=bad-mode and Saved Jobs now says so.
  const refused = jobsStrip({ error: 'bad-mode' });
  assert.equal(refused.kind, 'error');
  assert.match(refused.text, /nothing changed\. Press the switch again/);
  // A demo load that failed is an error, not information.
  assert.equal(jobsStrip({ demo: 'failed' }).kind, 'error');
});

test('New Job: each refusal says what to do, and a duplicate links to the saved job', () => {
  for (const code of ['no-url', 'bad-url', 'no-title', 'no-description', 'too-long', 'bad-job-type', 'bad-connects', 'duplicate']) {
    assert.equal(newJobStrip(code, undefined).kind, 'error', code);
  }
  assert.deepEqual(newJobStrip('duplicate', '12').link, { href: '/jobs#job-12', label: 'See the saved job.' });
  assert.equal(newJobStrip('no-url', '12').link, undefined);
});

test('Inbox: a decision names its job, and a Pursue whose workspace failed shows the failure only', () => {
  assert.deepEqual(inboxStrip({}, { decision: 'pass', title: 'Build a sales dashboard' }), { kind: 'success', text: 'Passed: “Build a sales dashboard”.' });
  const failed = inboxStrip({ error: 'no-workspace', decided: '4' }, { decision: 'pursue', title: 'Build a sales dashboard' });
  assert.equal(failed.kind, 'error');
  assert.match(failed.text, /“Build a sales dashboard”.*could not be opened.*Press Pursue on that job again/);
  assert.doesNotMatch(failed.text, /^Pursued/, 'no success beside the failure');
  assert.match(inboxStrip({ error: 'not-found' }).text, /Reload the Inbox/);
  assert.match(inboxStrip({ error: 'bad-decision' }).text, /press it again/);
});

test('Pipeline: every message says which job, and an empty column says what it would hold', () => {
  const job = { title: 'Sales dashboard', status: 'replied' };
  assert.deepEqual(pipelineStrip({ done: 'moved' }, job), { kind: 'success', text: 'Moved “Sales dashboard” to Replied.' });
  assert.deepEqual(pipelineStrip({ done: 'already' }, job), { kind: 'info', text: '“Sales dashboard” was already in Replied. Nothing changed.' });
  assert.deepEqual(pipelineStrip({ done: 'next' }, job), { kind: 'saved', text: 'Next action saved for “Sales dashboard”.' });
  assert.deepEqual(pipelineStrip({ done: 'cleared' }, job), { kind: 'saved', text: 'Next action cleared for “Sales dashboard”.' });
  assert.deepEqual(pipelineStrip({ done: 'noted' }, job), { kind: 'saved', text: 'Note added to “Sales dashboard”.' });
  const empty = pipelineStrip({ error: 'empty' }, job);
  assert.equal(empty.kind, 'error');
  assert.match(empty.text, /“Sales dashboard”.*note was empty.*Add Note/);
  assert.equal(pipelineStrip({ error: 'not-sent' }, undefined).kind, 'error');
  assert.equal(pipelineStrip({ error: 'bad-form' }, undefined).kind, 'error');
  const page = read('app/pipeline/page.tsx');
  assert.doesNotMatch(page, />\s*None\.\s*</, 'the bare “None.” is gone (Alphire UX 7.4)');
  assert.match(page, /emptyColumn\(col\.status, col\.label\)/);
  assert.doesNotMatch(page, /<Message\b/, 'the Pipeline no longer prints its result inside a card');
});

test('Preferences: a save names its version, a refusal says what to fix', () => {
  assert.deepEqual(preferencesStrip({}, { version: 5 }), { kind: 'saved', text: 'Saved as version 5.' });
  assert.match(preferencesStrip({ error: 'weights-total', total: '90' }).text, /add up to 90; they must add up to 100/);
});

test('Portfolio: a save and a removal name the entry, and an unconfirmed removal is an error', () => {
  assert.deepEqual(portfolioStrip({}, 'Example App'), { kind: 'saved', text: 'Saved “Example App”.' });
  assert.deepEqual(portfolioStrip({ removed: '1', project: 'Example App' }, undefined), { kind: 'success', text: 'Removed “Example App” from the portfolio.' });
  assert.match(portfolioStrip({ error: 'not-confirmed' }).text, /Nothing was removed.*confirm in the dialog/);
  assert.equal(portfolioStrip({ error: 'no-project' }).kind, 'error');
  assert.doesNotMatch(read('app/portfolio/page.tsx'), /No entries yet\./);
});

test('Proposal workspace: a save names its question, and a flagged draft points to “Blocks approval”', () => {
  assert.deepEqual(proposalStrip({ saved: 'answer' }, 'How soon can you start?'), { kind: 'saved', text: 'Answer saved for “How soon can you start?”.' });
  assert.deepEqual(proposalStrip({ saved: 'question' }, 'Do you know React?'), { kind: 'saved', text: 'Question added: “Do you know React?”.' });
  assert.equal(proposalStrip({ saved: 'draft' }).kind, 'saved');
  const flagged = proposalStrip({ saved: 'draft-flagged' });
  assert.equal(flagged.kind, 'info');
  assert.match(flagged.text, /Blocks approval/);
  assert.match(proposalStrip({ error: 'too-many' }).text, /at most 20 questions/);
  assert.match(proposalStrip({ error: 'bad-form' }).text, /Nothing was saved\. Reload this screen/);
  // Blank text has its own message for each box, and each names the button that is on the screen.
  assert.match(proposalStrip({ error: 'blank-question' }).text, /question box was empty.*press Add\./);
  assert.match(proposalStrip({ error: 'blank-draft' }).text, /draft box was empty.*press Save Draft\./);
  for (const code of ['long-question', 'long-draft', 'long-answer']) assert.match(proposalStrip({ error: code }).text, /longer than/);
});

test('Final review: each result names its job, and each refusal says what to do', () => {
  assert.match(reviewStrip({ done: 'approved' }, 'Sales dashboard').text, /^Approved “Sales dashboard”\./);
  assert.equal(reviewStrip({ done: 'already' }, 'J').kind, 'info');
  assert.match(reviewStrip({ done: 'sent' }, 'Sales dashboard').text, /The app sent nothing/);
  assert.equal(reviewStrip({ done: 'already-sent' }, 'J').kind, 'info');
  for (const code of ['bad-form', 'changed', 'blocked', 'not-approved', 'changed-sent']) {
    const m = reviewStrip({ error: code }, 'J');
    assert.equal(m.kind, 'error', code);
    assert.match(m.text, /Nothing was (approved|marked sent)/, code);
  }
  assert.match(reviewStrip({ error: 'blocked' }, 'J').text, /Blocks approval/);
});

test('a failure beats a success on the same address: one message at a time', () => {
  assert.equal(pipelineStrip({ done: 'moved', error: 'empty' }, { title: 'T', status: 'sent' }).kind, 'error');
  assert.equal(reviewStrip({ done: 'approved', error: 'blocked' }, 'T').kind, 'error');
  assert.equal(portfolioStrip({ error: 'not-found', removed: '1' }, undefined).kind, 'error');
});

test('an address with a made-up code says nothing and cannot break the page', () => {
  for (const bad of ['__proto__', 'constructor', 'toString', 'nope', ['a', 'b']]) {
    assert.equal(pipelineStrip({ done: bad, error: bad }, undefined), null);
    assert.equal(reviewStrip({ done: bad, error: bad }, 'J'), null);
    assert.equal(proposalStrip({ saved: bad, error: bad }, undefined), null);
    assert.equal(inboxStrip({ error: bad }, undefined), null);
  }
});

// ---- standing facts stay in the page ----

test('standing facts are not messages: every approval state and "Blocks approval" is still drawn in the page', () => {
  const review = read('app/proposals/[id]/review/page.tsx');
  for (const state of ['approved', 'cancelled', 'on-hold', 'none']) assert.match(review, new RegExp(`data-approval="${state}"`), `review: ${state}`);
  assert.match(review, /Your approval is gone\./);
  assert.match(review, /Your approval is on hold\./);
  assert.match(review, /<strong>✓ Approved<\/strong>/);
  assert.match(review, /data-sent="by-dane"/);
  assert.match(review, /Sent by Dane/);
  assert.match(review, /Nothing is sent from here\./);
  assert.match(review, /data-flag="blocks-approval"/);
  const workspace = read('app/proposals/[id]/page.tsx');
  assert.match(workspace, /data-approval=\{approval\.state\}/);
  assert.match(workspace, /Your approval is gone: /);
  assert.match(workspace, /Your approval is on hold: something now blocks it\./);
  assert.match(workspace, /Approved by you /);
  assert.match(workspace, /data-sent="by-dane"/);
  assert.match(workspace, /data-flag="blocks-approval"/);
  assert.match(workspace, /id="claim-flags"/);
  assert.match(workspace, /A draft only\./);
  assert.match(read('app/jobs/page.tsx'), /The AI could not read this post/);
  assert.match(read('app/jobs/page.tsx'), /This job is not scored/);
  // They take the shared message colours only.
  assert.match(read('app/globals.css'), /\.banner\.error\s*\{[^}]*--message-error/);
});

test('Copy keeps its result beside its button, because it says what to do with the text below', () => {
  const copy = read('app/proposals/[id]/review/copy_button.tsx');
  assert.match(copy, /Could not copy: select the text below and copy it by hand\./);
  assert.doesNotMatch(copy, /MessageStrip/);
});

// ---- the Remove dialog ----

test('Remove asks in one shared dialog that names the entry; only Remove takes it away (Alphire UX 9.1 to 9.3)', () => {
  const dialog = read('app/confirm_dialog.tsx');
  assert.match(dialog, /<dialog\b/);
  assert.match(dialog, /showModal\(\)/, 'a modal dialog: Escape closes it natively');
  assert.match(dialog, /Remove “\{name\}”\?/, 'it names the entry');
  // Cancel and × only close; the one submit button is the red Remove.
  assert.match(dialog, /<button type="button" className="btn" onClick=\{close\}[^>]*>\s*Cancel\s*</);
  assert.match(dialog, /className="btn btn-sm dialog-close"[^>]*onClick=\{close\}/);
  assert.equal(dialog.match(/type="submit"/g)?.length, 1);
  assert.match(dialog, /type="submit" className="btn btn-danger">\s*Remove\s*</);
  assert.match(dialog, /name="confirm" value="1"/);
  const page = read('app/portfolio/page.tsx');
  assert.match(page, /<ConfirmRemove\b/);
  assert.doesNotMatch(page, /name="confirm"/, 'the checkbox is gone');
  assert.doesNotMatch(page, /Yes, Remove This Entry for Good/);
  const css = read('app/globals.css');
  assert.match(css, /\.confirm-dialog\s*\{[^}]*box-sizing:\s*border-box;[^}]*width:\s*max-content;[^}]*min-width:\s*min\([^)]*\);[^}]*max-width:\s*75vw;[^}]*background:\s*var\(--bg-surface\)/);
  assert.match(css, /\.dialog-text\s*\{[^}]*max-width:\s*56ch/);
});

test('the strip sends nothing but its own rules to the browser (the database must never reach it)', () => {
  // Importing lib/messages.ts from the strip pulled node:sqlite into the browser and broke every page (found in a real browser, UB-39).
  const strip = read('app/message_strip.tsx');
  for (const m of strip.matchAll(/from '([^']+)'/g)) assert.match(m[1], /^(react|\.\.\/lib\/message_rules\.ts)$/, `the strip imports ${m[1]}`);
  assert.doesNotMatch(read('lib/message_rules.ts'), /^import\s/m, 'message_rules.ts imports nothing');
  const dialog = read('app/confirm_dialog.tsx');
  for (const m of dialog.matchAll(/from '([^']+)'/g)) assert.match(m[1], /^(react|lucide-react)$/, `the dialog imports ${m[1]}`);
});

test('Pipeline: an empty column never says "yet", and Sent says how a job gets there', () => {
  assert.match(emptyColumn('sent', 'Sent'), /“I sent it”/);
  for (const [s, l] of [['sent', 'Sent'], ['replied', 'Replied'], ['won', 'Won']]) assert.doesNotMatch(emptyColumn(s, l), /\byet\b/);
  assert.match(emptyColumn('replied', 'Replied'), /“Move To”/);
});

test('Every redirect after a form keeps the reader by their work (Alphire UX 7.2 exception)', () => {
  const route = (p) => read(`app/api/${p}/route.ts`);
  assert.match(route('decisions'), /decided=\$\{saved\.id\}#job-\$\{saved\.opportunityId\}/);
  assert.match(route('decisions'), /error=no-workspace#job-/);
  const proposals = route('proposals');
  assert.match(proposals, /error=too-many#add-question/);
  assert.match(proposals, /error=\$\{problem\.error\}#\$\{problem\.anchor\}/);
  assert.match(proposals, /error=bad-form#q-\$\{action\.questionId\}/);
  assert.match(proposals, /redirect\(`\$\{back\}#draft`/);
  const portfolio = route('portfolio');
  assert.match(portfolio, /saved=\$\{id\}#entry-\$\{id\}/);
  assert.match(portfolio, /saved=\$\{added\}#entry-\$\{added\}/);
  assert.match(portfolio, /error=\$\{read\.error\}#add-entry/);
  assert.match(portfolio, /#portfolio-entries/);
  assert.match(route('approvals'), /#approval/);
  assert.match(route('sent'), /#send/);
});

test('The confirm dialog keeps the browser’s own fixed position and leaves room for the ×', () => {
  const css = read('app/globals.css');
  const block = css.match(/\.confirm-dialog \{[^}]*\}/)[0];
  assert.doesNotMatch(block, /position:\s*relative/);
  assert.match(css, /\.confirm-dialog h2 \{[^}]*padding-right/);
});

test('A narrow screen keeps a jump clear of the taller strip, and the add-question box cannot be sent blank', () => {
  const css = read('app/globals.css');
  assert.match(css, /@media \(max-width: 40rem\)\s*\{\s*main \[id\]\s*\{\s*scroll-margin-top:\s*9rem;/);
  const page = read('app/proposals/[id]/page.tsx');
  assert.match(page, /<form id="add-question"/);
  assert.match(page, /name="question" maxLength=\{MAX_QUESTION\} required/);
});

test('Saved Jobs: Score Again names the job and its old and new score, for each way it can end (UB-43)', () => {
  const strip = (a, title) => jobsStrip({ saved: undefined, demo: undefined, error: undefined, ...a }, undefined, title);
  assert.deepEqual(strip({ scored: '4', was: '45', now: '60' }, 'Bakery site'), { kind: 'success', text: 'Scored “Bakery site” again: 45, now 60.' });
  assert.deepEqual(strip({ scored: '4', was: '45', now: '45' }, 'Bakery site'), { kind: 'success', text: 'Scored “Bakery site” again: 45, no change.' });
  assert.match(strip({ scored: '4', was: '45', now: 'apart' }, 'Bakery site').text, /45, now set apart: it matches something you do not take\.$/);
  assert.match(strip({ scored: '4', was: 'none', now: '60' }, 'Bakery site').text, /no score yet, now 60\.$/);
  const failed = strip({ scored: '4', was: '45', error: 'score-failed' }, 'Bakery site');
  assert.equal(failed.kind, 'error');
  assert.match(failed.text, /failed, so its old score stays \(45\)\. Press Score Again to try once more\./);
  const neverScored = strip({ scored: '4', was: 'none', error: 'score-failed' }, 'Bakery site');
  assert.match(neverScored.text, /failed, so it still has no score\. Press Score Again/);
  assert.doesNotMatch(neverScored.text, /old score stays/);
  assert.match(strip({ error: 'score-not-saved' }).text, /could not be saved.*Nothing about the job changed/);
  assert.equal(strip({ scored: '4', was: 'junk', now: '60' }, 'Bakery site'), null, 'a made-up address shows nothing');
  assert.equal(strip({ scored: '4', was: '45', now: '60' }, undefined), null, 'a job that is gone shows nothing');
  assert.equal(strip({ error: 'not-found' }).kind, 'error');
  for (const p of ['scored', 'was', 'now']) assert.ok(RESULT_PARAMS.includes(p), `${p} leaves the address once shown`);
});
