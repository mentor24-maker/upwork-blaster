// Lists as tables (Alphire UX 8, UB-40). The search and sort rules are plain
// functions (lib/table_rows.ts) and run here; the screens are checked as text,
// because the test runner does not draw React.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { jobSearchText, matchRows, rowIdFromHash, searchHidesLinkedRow, sortRows } from '../lib/table_rows.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const css = read('app/globals.css');

const row = (id, text, sort = {}) => ({ id, text, sort });
const rows = [
  row('job-1', 'Dashboard build Acme 500', { title: 'Dashboard build', budget: 500, client: 'Acme' }),
  row('job-2', 'Chatbot Beta 1,200', { title: 'Chatbot', budget: 1200, client: 'Beta' }),
  row('job-3', 'Audit unknown', { title: 'Audit', budget: null, client: null }),
  row('job-4', `${'x'.repeat(40)} Gamma`, { title: 'x'.repeat(40), budget: 90, client: 'Gamma' }),
];

test('search keeps the rows holding every word, in any case, and an empty search keeps all', () => {
  assert.deepEqual(matchRows(rows, '').map((r) => r.id), ['job-1', 'job-2', 'job-3', 'job-4']);
  assert.deepEqual(matchRows(rows, '  ').map((r) => r.id), ['job-1', 'job-2', 'job-3', 'job-4']);
  assert.deepEqual(matchRows(rows, 'DASHBOARD acme').map((r) => r.id), ['job-1']);
  assert.deepEqual(matchRows(rows, 'dashboard beta'), []);
  assert.deepEqual(matchRows(rows, 'unknown').map((r) => r.id), ['job-3'], 'an unknown fact can be searched for');
});

test('sort orders by one column, numbers as numbers, unknown last either way, ties in their own order', () => {
  assert.deepEqual(sortRows(rows, 'budget', 'ascending').map((r) => r.id), ['job-4', 'job-1', 'job-2', 'job-3']);
  assert.deepEqual(sortRows(rows, 'budget', 'descending').map((r) => r.id), ['job-2', 'job-1', 'job-4', 'job-3']);
  assert.deepEqual(sortRows(rows, 'client', 'ascending').map((r) => r.id), ['job-1', 'job-2', 'job-4', 'job-3']);
  assert.deepEqual(sortRows(rows, null, 'descending').map((r) => r.id), ['job-1', 'job-2', 'job-3', 'job-4'], 'no column keeps the page order');
  assert.deepEqual(rows.map((r) => r.id), ['job-1', 'job-2', 'job-3', 'job-4'], 'sorting never changes the list it was given');
});

test('a link to one row still finds it when a search hides that row', () => {
  assert.equal(rowIdFromHash('#job-2'), 'job-2');
  assert.equal(rowIdFromHash(''), null);
  assert.equal(searchHidesLinkedRow(rows, 'dashboard', '#job-2'), true, 'the search must be cleared for the link to land');
  assert.equal(searchHidesLinkedRow(rows, 'dashboard', '#job-1'), false);
  assert.equal(searchHidesLinkedRow(rows, '', '#job-2'), false);
  assert.equal(searchHidesLinkedRow(rows, 'dashboard', '#nothing-here'), false, 'an address naming no row clears nothing');
  assert.equal(searchHidesLinkedRow(rows, 'dashboard', '#job-%E0%A4%A'), false, 'a broken address is ignored');
});

const TABLES = [
  ['app/jobs/page.tsx', 'job-${j.id}', 'sortable'],
  ['app/portfolio/page.tsx', 'entry-${e.id}', 'sortable'],
  ['app/activity/page.tsx', 'activity-${l.id}', 'sortable'],
  ['app/preferences/page.tsx', 'version-${v.version}', null],
  ['app/proposals/[id]/versions/page.tsx', 'v-${v.versionNo}', null],
];

test('the five lists are the shared table, and each row keeps the id its links use (Alphire UX 8.1, 8.8)', () => {
  for (const [file, id, sortable] of TABLES) {
    const text = read(file);
    assert.match(text, /<DataTable\b/, `${file} draws the shared table`);
    assert.ok(text.includes(`id: \`${id}\``), `${file}: a row keeps id ${id}`);
    assert.doesNotMatch(text, /className="[^"]*\brow-item\b/, `${file} has no row-item stack left`);
    if (sortable) assert.match(text, /searchLabel="Search /, `${file} has a search`);
    if (sortable) assert.match(text, /sortable: true/, `${file} sorts`);
  }
});

test('every link into a list lands on a row id the list writes', () => {
  const pages = read('app/jobs/page.tsx') + read('app/portfolio/page.tsx');
  for (const [from, shape] of [
    ['lib/messages.ts', /#job-\$\{/],
    ['app/api/portfolio/route.ts', /#entry-\$\{/],
  ]) assert.match(read(from), shape, `${from} still links to a row`);
  assert.match(pages, /`job-\$\{j\.id\}`/);
  assert.match(pages, /`entry-\$\{e\.id\}`/);
  // The Inbox and Pipeline cards that carry the same job link keep their own ids.
  assert.match(read('app/inbox/page.tsx'), /id=\{`job-\$\{card\.job\.id\}`\}/);
});

test('the table scrolls inside its own wrap, sorts with a button and aria-sort, and clears from the keyboard (8.3, 8.7)', () => {
  const table = read('app/data_table.tsx');
  assert.match(table, /className="table-wrap"/);
  assert.match(table, /aria-sort=/);
  assert.match(table, /<button type="button" className="sort-btn"/, 'sorting is a real button in the heading');
  assert.match(table, /e\.key === 'Escape'/, 'Escape clears the search');
  assert.match(table, /aria-label="Clear the Search"/);
  assert.match(table, /type="search"/);
  assert.doesNotMatch(table, /style=/);
  assert.match(css, /\.table-wrap\s*\{[^}]*overflow:\s*auto/);
  assert.match(css, /\.table-wrap\s*\{[^}]*max-height:\s*max\(20rem, calc\(100vh - 10rem\)\)/);
  assert.match(css, /\.data-table th\s*\{[^}]*background:\s*var\(--table-head-bg\)/);
  assert.match(css, /\.data-table th\s*\{[^}]*position:\s*sticky/, 'the heading row stays while rows scroll');
});

test('a 40-character word never pushes the page sideways: cells wrap anywhere and no table has a pixel min-width (8.4, 10.3)', () => {
  assert.match(css, /\.data-table td strong,[^{]*\{[^}]*overflow-wrap:\s*anywhere/, 'names, links and notes wrap anywhere');
  assert.match(css, /\.data-table th,\s*\.data-table td\s*\{[^}]*overflow-wrap:\s*anywhere/);
  assert.match(css, /\.table-block\s*\{[^}]*min-width:\s*0/);
  assert.match(css, /\.table-wrap\s*\{[^}]*min-width:\s*0/);
  const tableRules = [...css.matchAll(/([^{}]*(?:table|sort-btn|icon-btn)[^{}]*)\{([^}]*)\}/g)];
  for (const [, selector, body] of tableRules) assert.doesNotMatch(body, /min-width:\s*\d+px/, `${selector.trim()} has no fixed min-width`);
});

test('row actions are Lucide icons at stroke width 1, each with an aria-label (3.8, 3.10, 10.1)', () => {
  for (const file of ['app/data_table.tsx', 'app/confirm_dialog.tsx', 'app/jobs/page.tsx', 'app/activity/page.tsx']) {
    const text = read(file);
    assert.match(text, /from 'lucide-react'/, `${file} takes its icons from Lucide`);
    for (const m of text.matchAll(/<(?:ExternalLink|ArrowUpRight|Trash2|RefreshCw)\b[^>]*>/g)) assert.match(m[0], /strokeWidth=\{1\}/, `${file}: ${m[0]}`);
  }
  assert.match(read('app/jobs/page.tsx'), /aria-label=\{`Open the Upwork post for \$\{j\.title\}`\}/);
  const jobsPage = read('app/jobs/page.tsx');
  assert.match(jobsPage, /action="\/api\/score-again"/);
  assert.match(jobsPage, /title="Score Again"\s+aria-label=\{`Score Again: \$\{j\.title\}`\}/, 'Score Again has its name on hover and for screen readers');
  assert.match(read('app/confirm_dialog.tsx'), /aria-label=\{`Remove “\$\{name\}”`\}/);
});

test('every fact a list showed is still shown, including unknown and why the AI could not read or score a job', () => {
  const jobs = read('app/jobs/page.tsx');
  for (const fact of ['Budget', 'Type', 'Posted', 'Connects', 'Client', 'Saved', 'The AI could not read this post', 'This job is not scored', 'unknown'])
    assert.ok(jobs.includes(fact), `Saved Jobs still shows ${fact}`);
  const portfolio = read('app/portfolio/page.tsx');
  for (const fact of ['Approved for use', 'Not approved', 'features', 'links', 'Last Saved', 'Edit']) assert.ok(portfolio.includes(fact), `Portfolio still shows ${fact}`);
  assert.match(read('app/activity/page.tsx'), /Search covers/, 'Activity says what its search covers');
});

test('the Inbox and the Pipeline stay cards, and the Inbox keeps its rank order with no sort', () => {
  for (const file of ['app/inbox/page.tsx', 'app/pipeline/page.tsx']) {
    const text = read(file);
    assert.doesNotMatch(text, /DataTable|<table/, `${file} stays cards`);
    assert.match(text, /className="card/, `${file} uses the shared card style`);
  }
});

test('Budget sorts by the amount in real budget text, unreadable last; Posted has no sort button', async () => {
  const { budgetAmounts } = await import('../lib/score.ts');
  const budgets = ['$1,500', '$2k', '$40-60/hr', '$500', '800', '$1-2k', 'Negotiable'];
  const amount = (b) => budgetAmounts(b)[0] ?? null;
  const budgetRows = budgets.map((b, i) => row(`job-${i}`, b, { budget: amount(b) }));
  assert.deepEqual(sortRows(budgetRows, 'budget', 'ascending').map((r) => r.text), ['$40-60/hr', '$500', '800', '$1-2k', '$1,500', '$2k', 'Negotiable']);
  assert.deepEqual(sortRows(budgetRows, 'budget', 'descending').map((r) => r.text), ['$2k', '$1,500', '$1-2k', '800', '$500', '$40-60/hr', 'Negotiable']);
  const jobs = read('app/jobs/page.tsx');
  assert.match(jobs, /budgetAmounts\(j\.budget\)/, 'the Budget sort reads the amount, not the text');
  assert.match(jobs, /\{ key: 'posted', label: 'Posted' \}/, 'Posted holds words, so it has no sort button');
  assert.doesNotMatch(jobs, /posted: j\.postedAt,/, 'Posted is not a sort key');
  assert.match(jobs, /<a href=\{j\.url\}[^>]*>\s*<strong>\{j\.title\}/, 'the title opens the Upwork post, as the guide says');
});

test('a search hides rows without removing them, so an open edit form keeps its typing', () => {
  const table = read('app/data_table.tsx');
  assert.match(table, /hidden=\{hidden\}/, 'a non-matching row is hidden');
  assert.doesNotMatch(table, /shown\.map/, 'rows are never dropped from the page by a search');
  assert.match(css, /\.data-table tr\[hidden\]\s*\{[^}]*display:\s*none/);
});

test('Portfolio Features and Links columns keep a readable width in rem', () => {
  assert.match(css, /\.data-table td\.col-features\s*\{[^}]*min-width:\s*\d+rem/);
  assert.match(css, /\.data-table td\.col-links\s*\{[^}]*min-width:\s*\d+rem/);
  assert.match(read('app/data_table.tsx'), /className=\{`col-\$\{c\.key\}`\}/);
});

test('a saved job\'s search text says "unknown" for every empty field the table shows that way', () => {
  const empty = { title: 'Audit', budget: null, jobType: null, postedAt: null, connectsCost: null, client: null };
  const text = jobSearchText(empty);
  assert.equal(text.split('unknown').length - 1, 5, 'budget, type, posted, connects and client');
  const only = jobSearchText({ ...empty, budget: '$500', jobType: 'fixed', postedAt: 'yesterday', connectsCost: 12, client: 'Acme' });
  assert.ok(!only.includes('unknown'));
  assert.deepEqual(matchRows([{ id: 'job-1', text, sort: {} }, { id: 'job-2', text: only, sort: {} }], 'unknown').map((r) => r.id), ['job-1']);
});

test('plain text cells wrap long words and the browser\'s own search clear button is hidden', () => {
  assert.match(css, /\.data-table th,\s*\.data-table td \{[^}]*overflow-wrap: anywhere/);
  assert.match(css, /::-webkit-search-cancel-button/);
});

test('a job set apart that already has a decision keeps its Pursue, Pass and Revisit buttons (UB-43)', () => {
  const page = read('app/inbox/page.tsx');
  const excluded = page.slice(page.indexOf('id="excluded"'), page.indexOf('id="not-scored"'));
  assert.match(excluded, /<Decision card=\{c\}[^>]*\/>\s*\{c\.decision \? <Buttons card=\{c\} \/> : null\}/);
});
