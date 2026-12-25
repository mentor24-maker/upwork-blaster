// Upwork Blaster follows the Alphire UX rulebook (UB-37, docs/ALPHIRE_UX.md).
// Checked here, in `npm run verify`: the shared values are the copy that was
// taken (Alphire UX 2.2); no colour is typed into a screen (2.1, 2.3); every
// screen has one title row and sits behind the one header (4.1, 10.9); the
// capital letters of section 1 hold on what a screen writes out.
//
// The private alphire-ux repository is not readable from GitHub's check, so
// the copy is compared with the commit and fingerprint it was taken from.

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { ModeBar } from '../lib/mode.ts';
import { NAV_LINKS, sectionOf } from '../app/nav.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(join(ROOT, path), 'utf8');

// Where the values at the top of app/globals.css came from. docs/ALPHIRE_UX.md
// says how to take a newer copy.
export const COPIED_FROM = {
  repository: 'mentor24-maker/alphire-ux',
  file: 'css/tokens.css',
  commit: 'd03515eb1773cc85c1942c10d14fb812ac00572a',
  sha256: 'ba03af6dc9ce4d5cd0ac2169c71eabcc2b1a55e44ed0b6a65418ca13b056be3b',
};
const OWN_MARKER = "\n/* ==== Upwork Blaster's own values and styles";

const withoutComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
const declared = (css) => {
  const out = {};
  for (const m of withoutComments(css).matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) out[m[1]] = m[2].trim().replace(/\s+/g, ' ');
  return out;
};

const globals = read('app/globals.css');
const cut = globals.indexOf(OWN_MARKER);
const copied = globals.slice(0, cut);
const own = globals.slice(cut);

test('app/globals.css starts with the Alphire UX values, with a marker after them', () => {
  assert.ok(cut > 0, `the marker line "${OWN_MARKER.trim()}" is missing from app/globals.css`);
});

test('every Alphire UX value is as it was copied, and one that changed is named', () => {
  const expected = JSON.parse(read('test/fixtures/alphire_tokens.json'));
  const now = declared(copied);
  const problems = [];
  for (const [name, value] of Object.entries(expected)) {
    if (!(name in now)) problems.push(`${name} is gone (was ${value})`);
    else if (now[name] !== value) problems.push(`${name} is ${now[name]}, was ${value}`);
  }
  for (const name of Object.keys(now)) if (!(name in expected)) problems.push(`${name} was added`);
  assert.deepEqual(problems, [], 'app/globals.css has Alphire UX values that are not the copy that was taken (Alphire UX 2.2)');
});

test('the Alphire UX part of app/globals.css is the file that was taken, byte for byte', () => {
  const now = createHash('sha256').update(copied).digest('hex');
  assert.equal(
    now,
    COPIED_FROM.sha256,
    `the top of app/globals.css is not ${COPIED_FROM.repository}'s ${COPIED_FROM.file} at ${COPIED_FROM.commit}. ` +
      'It is never edited here: put it back, or take a newer copy as docs/ALPHIRE_UX.md says.',
  );
});

test('Upwork Blaster’s own values never redefine an Alphire UX one, and every name used is defined', () => {
  const shared = declared(copied);
  const mine = declared(own);
  assert.deepEqual(Object.keys(mine).filter((n) => n in shared), []);
  const all = new Set([...Object.keys(shared), ...Object.keys(mine)]);
  const used = [...withoutComments(globals).matchAll(/var\(\s*(--[\w-]+)/g)].map((m) => m[1]);
  assert.deepEqual([...new Set(used)].filter((n) => !all.has(n)), []);
});

// ── No colour typed into a screen (Alphire UX 2.1, 2.3) ──────────────────

function filesUnder(dir, pattern) {
  const out = [];
  for (const entry of readdirSync(join(ROOT, dir), { withFileTypes: true, recursive: true })) {
    if (entry.isFile() && pattern.test(entry.name)) out.push(relative(ROOT, join(entry.parentPath, entry.name)));
  }
  return out.sort();
}

// A file allowed to type a colour, and why. None needs to today.
const COLOUR_EXCEPTIONS = new Map([['app/globals.css', 'holds the values']]);

const COLOUR_WRITTEN = [
  [/#[0-9a-fA-F]{3,8}(?![\w-])/, 'a hex colour'],
  [/\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color-mix)\(/i, 'a colour function'],
  [/\b(?:color|background|backgroundColor|borderColor|border|outline|fill|stroke)\s*:\s*['"`]/, 'a style property written in a screen'],
];

test('no colour is typed into a file under app/ outside app/globals.css', () => {
  const files = [...filesUnder('app', /\.(?:tsx?|css)$/), 'lib/mode.ts'].filter((f) => !COLOUR_EXCEPTIONS.has(f));
  assert.ok(files.length > 15, 'the screens were found');
  const found = [];
  for (const file of files) {
    const text = read(file).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    for (const [pattern, what] of COLOUR_WRITTEN) {
      const hit = text.match(pattern);
      if (hit) found.push(`${file}: ${what} (${hit[0]})`);
    }
    if (/\bstyle=\{/.test(text)) found.push(`${file}: a style attribute (use a class from app/globals.css)`);
  }
  assert.deepEqual(found, []);
});

test('the check sees a colour typed in', () => {
  for (const line of ["color: '#a40000'", 'background: #fff', 'x = rgba(0,0,0,.5)', "{ background: 'red' }"]) {
    assert.ok(COLOUR_WRITTEN.some(([p]) => p.test(line)), line);
  }
  for (const line of ['href="#add-entry"', 'className="error-text"']) {
    assert.ok(!COLOUR_WRITTEN.some(([p]) => p.test(line)), line);
  }
});

test('app/globals.css writes no colour of its own outside the named values', () => {
  const sheet = withoutComments(own);
  const outsideRoot = sheet.replace(/:root\s*\{[^}]*\}/g, '');
  assert.deepEqual(outsideRoot.match(/#[0-9a-fA-F]{3,8}\b|\brgba?\(/g) ?? [], []);
});

// ── The header and the title row (Alphire UX 4.1, 4.2, 10.9) ─────────────

const pages = filesUnder('app', /^page\.tsx$/);

test('every screen has one title row with one <h1>, and writes no <h1> of its own', () => {
  assert.ok(pages.length >= 12, `found ${pages.length} screens`);
  for (const page of pages) {
    const text = read(page);
    assert.equal((text.match(/<PageTop\b/g) ?? []).length, 1, `${page} has one title row`);
    assert.doesNotMatch(text, /<h1\b/, `${page} writes no <h1> beside the title row`);
  }
  const top = read('app/page_top.tsx');
  assert.equal((top.match(/<h1>/g) ?? []).length, 1);
});

test('the title row’s line under the title is one short sentence (Alphire UX 4.3)', () => {
  for (const page of pages) {
    const note = read(page).match(/\bnote="([^"]*)"/);
    if (!note) continue;
    assert.ok(note[1].length <= 150, `${page}: ${note[1].length} characters`);
    assert.equal((note[1].match(/[.!?](?:\s|$)/g) ?? []).length <= 1, true, `${page}: more than one sentence`);
  }
});

test('every screen can be reached from the header or from Home', () => {
  const home = read('app/page.tsx');
  const fromHome = [...home.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
  const reachable = new Set([...NAV_LINKS.map((l) => l.href), ...fromHome]);
  const fixed = pages
    .map((p) => '/' + dirname(relative('app', p)).replace(/^\./, ''))
    .map((p) => (p === '/' ? '/' : p.replace(/\/$/, '')))
    .filter((p) => !p.includes('['));
  for (const route of fixed) {
    if (route === '/' || route === '/sign-in') continue;
    assert.ok(reachable.has(route), `${route} is in neither the header nor Home`);
  }
  // The pages with an id in the address are reached from the Inbox card and from each other.
  assert.match(read('app/inbox/page.tsx'), /\/proposals\/\$\{proposal\}/);
  assert.match(read('app/proposals/[id]/page.tsx'), /\/proposals\/\$\{proposal\.id\}\/review/);
  assert.match(read('app/proposals/[id]/page.tsx'), /\/proposals\/\$\{proposal\.id\}\/versions/);
});

test('the header marks the open section, and a proposal sits under Inbox', () => {
  assert.equal(sectionOf('/inbox'), '/inbox');
  assert.equal(sectionOf('/jobs'), '/jobs');
  assert.equal(sectionOf('/jobs/new'), '/jobs');
  assert.equal(sectionOf('/proposals/4'), '/inbox');
  assert.equal(sectionOf('/proposals/4/review'), '/inbox');
  assert.equal(sectionOf('/proposals/4/versions'), '/inbox');
  assert.equal(sectionOf('/'), null);
  assert.equal(sectionOf('/sign-in'), null);
  assert.equal(sectionOf(null), null);
  assert.deepEqual(NAV_LINKS.map((l) => l.label), ['Inbox', 'Saved Jobs', 'Pipeline', 'Preferences', 'Portfolio', 'Activity']);
  const header = read('app/site_header.tsx');
  assert.match(header, /aria-current=/);
  assert.match(header, /href="\/"/, 'the app’s name links to Home');
});

test('the layout loads the stylesheet once, shows the header only when signed in, and the banner always', () => {
  const layout = read('app/layout.tsx');
  assert.equal((layout.match(/import '\.\/globals\.css'/g) ?? []).length, 1);
  assert.match(layout, /mode === 'demo' \? <ModeBar mode=\{mode\} canSwitch=\{isIn\} \/> : null/, 'the banner is not inside the signed-in branch');
  const banner = layout.indexOf('<ModeBar mode={mode} canSwitch={isIn}');
  assert.ok(banner > 0 && banner < layout.indexOf('<SiteHeader>'), 'the banner is above the header');
  assert.ok(layout.indexOf('{isIn ? (') > banner, 'the header is the only thing the signed-in test guards');
  assert.match(layout, /Sign Out/);
});

test('sign-in is styled for a signed-out visitor without a new way through the gate', () => {
  // The stylesheet is served from /_next/static/, which the proxy already leaves out of the gate (and holds no data).
  const proxy = read('proxy.ts');
  assert.match(proxy, /matcher: \['\/\(\(\?!_next\/static\/\|_next\/image\$\|_next\/image\/\|favicon\\\\\.ico\$\)\.\*\)'\]/);
  assert.match(read('app/sign-in/page.tsx'), /<PageTop/);
});

// ── The Demo banner is an exception (docs/ALPHIRE_UX.md) ─────────────────

test('the Demo banner is black on yellow, and never looks like a message', () => {
  const markup = renderToStaticMarkup(createElement(ModeBar, { mode: 'demo', canSwitch: false }));
  assert.match(markup, /class="demo-banner"/);
  assert.match(markup, /DEMO MODE: made-up data, nothing here is real/);
  const rule = own.match(/\.demo-banner\s*\{([^}]*)\}/)[1];
  assert.match(rule, /background:\s*var\(--ub-demo-bg\)/);
  assert.match(rule, /color:\s*var\(--ink-primary\)/);
  assert.match(rule, /border:\s*3px solid var\(--border-black\)/);
  assert.match(own, /--ub-demo-bg:\s*#ffd400/);
  assert.match(read('docs/ALPHIRE_UX.md'), /Demo banner/);
});

test('Version History’s screen-reader words have a style to hide them', () => {
  assert.match(own, /\.sr-only\s*\{[^}]*clip:/);
  assert.match(read('app/proposals/[id]/versions/page.tsx'), /className="sr-only"/);
});

// ── Capital letters (Alphire UX 1.1, 1.3) ────────────────────────────────

const SMALL = new Set('a an the and but or nor for so yet as at by in of on to up via per vs with from into onto'.split(' '));

/** The words that break Title Case, or none. A small word is lower case only in the middle, never last. */
export function titleCaseProblems(text) {
  const words = text.trim().split(/\s+/);
  const problems = [];
  words.forEach((word, i) => {
    const bare = word.replace(/^[("“‘']+|[)”’",.:;!?]+$/g, '');
    if (!/^[A-Za-z]/.test(bare)) return;
    const afterColon = i > 0 && /[:(]$/.test(words[i - 1]);
    const middle = i > 0 && i < words.length - 1 && !afterColon;
    for (const part of bare.split('-')) {
      if (!/^[A-Za-z]/.test(part)) continue;
      const lowerOk = middle && SMALL.has(part.toLowerCase());
      const startsUpper = /^[A-Z]/.test(part);
      if (lowerOk ? startsUpper && part !== part.toLowerCase() && !/^[A-Z]{2,}$/.test(part) : !startsUpper) problems.push(part);
    }
  });
  return problems;
}

test('the capital-letters check reads the rule word by word', () => {
  assert.deepEqual(titleCaseProblems('Save as a New Version'), []);
  assert.deepEqual(titleCaseProblems('Set Aside by Your Exclusions (3)'), []);
  assert.deepEqual(titleCaseProblems('Technology You Work In'), []);
  assert.deepEqual(titleCaseProblems('Reason (Optional):'), []);
  assert.deepEqual(titleCaseProblems('Save job'), ['job']);
  assert.deepEqual(titleCaseProblems('Technology you work in'), ['you', 'work', 'in']);
  assert.deepEqual(titleCaseProblems('Move to'), ['to']);
});

test('buttons, headings, summaries, legends and labels a screen writes out are in Title Case', () => {
  const files = [...filesUnder('app', /\.tsx$/)];
  const found = [];
  let seen = 0;
  for (const file of files) {
    const text = read(file);
    // Words between a tag and its closing tag, with nothing computed in them.
    for (const m of text.matchAll(/<(h[1-6]|button|summary|legend|th|strong)\b[^>]*>\s*([^<>{}]+?)\s*<\/\1>/g)) {
      if (m[1] === 'strong') continue;
      seen += 1;
      for (const word of titleCaseProblems(m[2])) found.push(`${file}: “${m[2]}”: ${word}`);
    }
    for (const m of text.matchAll(/\b(?:title|label)(?:=|: )['"]([^'"]+)['"]/g)) {
      seen += 1;
      for (const word of titleCaseProblems(m[1])) found.push(`${file}: “${m[1]}”: ${word}`);
    }
  }
  // Fails on purpose if the pattern stops matching (Alphire UX 1.4).
  assert.ok(seen >= 25, `the check read ${seen} names; the pattern no longer matches the screens`);
  assert.deepEqual(found, []);
});
