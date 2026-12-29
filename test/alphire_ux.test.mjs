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
  commit: '645b647abfc026788b9220ad39cb2d42da56ae8b',
  sha256: 'c92e1ec1915e8bd6d96994c9f0f66b1e187e833da0b1370f54c087bb0ccc6a9c',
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

// ── Buttons and forms (Alphire UX 3 and 6, UB-38) ────────────────────────

const screenFiles = [...filesUnder('app', /\.tsx$/), 'lib/mode.ts'];
const stripped = (file) => read(file).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

/** Every <button> and every createElement('button') in a file, as the text of its opening tag. */
export function buttonTags(text) {
  return [
    ...[...text.matchAll(/<button\b[^>]*>/g)].map((m) => m[0]),
    ...[...text.matchAll(/createElement\(\s*'button',\s*\{[^}]*\}/g)].map((m) => m[0]),
  ];
}
const KINDS = ['btn-primary', 'btn-save', 'btn-danger'];
// Controls that are not one of the four kinds, each with its reason (Alphire UX 3.11).
export const NOT_A_KIND = {
  'icon-btn': 'a square icon button: a row action (3.8, 3.10) or the table search\'s clear control; the icon has an aria-label',
  'sort-btn': 'the sort button inside a table heading (8.7); it takes the heading\'s colours and shows a focus ring',
};
const kindProblem = (tag) => {
  const classes = (tag.match(/class(?:Name)?(?:=|:\s*)(?:\{?\s*)?['"]([^'"]*)['"]/) ?? [])[1];
  if (classes && Object.keys(NOT_A_KIND).some((k) => classes.split(/\s+/).includes(k))) {
    return /aria-label=|\bsort-btn\b/.test(tag) ? null : 'an icon button needs an aria-label';
  }
  if (!classes || !/(?:^|\s)btn(?:\s|$)/.test(classes)) return 'has no kind (class "btn" plus at most one of btn-primary, btn-save, btn-danger)';
  if (KINDS.filter((k) => classes.split(/\s+/).includes(k)).length > 1) return 'has two kinds';
  return null;
};

test('an icon button or a sort button is listed, not a kind, and an icon needs its label (Alphire UX 3.8, 3.11)', () => {
  assert.equal(kindProblem('<button type="button" className="icon-btn" aria-label="Clear the search">'), null);
  assert.equal(kindProblem('<button type="button" className="sort-btn" onClick={x}>'), null);
  assert.equal(kindProblem('<button type="button" className="icon-btn">'), 'an icon button needs an aria-label');
});

test('the check for a button with no kind sees one', () => {
  assert.equal(kindProblem('<button type="submit">'), 'has no kind (class "btn" plus at most one of btn-primary, btn-save, btn-danger)');
  assert.ok(kindProblem('<button type="submit" className="btn-save">'));
  assert.ok(kindProblem('<button className="btn btn-save btn-danger">'));
  assert.equal(kindProblem('<button type="submit" className="btn btn-save">'), null);
  assert.equal(kindProblem("createElement('button', { type: 'submit', className: 'btn' }"), null);
});

test('every button on every screen takes one of the four kinds (Alphire UX 3.1)', () => {
  const found = [];
  let seen = 0;
  for (const file of screenFiles) {
    for (const tag of buttonTags(stripped(file))) {
      seen += 1;
      const problem = kindProblem(tag);
      if (problem) found.push(`${file}: ${tag.slice(0, 80)} ${problem}`);
    }
  }
  assert.ok(seen >= 20, `the check read ${seen} buttons; the pattern no longer matches the screens`);
  assert.deepEqual(found, []);
});

test('a link drawn as a button takes a kind too, and the one blue button is in the title row (Alphire UX 3.7)', () => {
  for (const file of screenFiles) {
    const text = stripped(file);
    for (const m of text.matchAll(/<a\b[^>]*className="[^"]*\bbtn\b[^"]*"[^>]*>/g)) assert.equal(kindProblem(m[0]), null, `${file}: ${m[0]}`);
    const blue = [...text.matchAll(/btn-primary/g)];
    assert.ok(blue.length <= 1, `${file} has ${blue.length} blue buttons`);
    if (blue.length === 1) {
      const actions = text.indexOf('actions={');
      assert.ok(actions >= 0 && blue[0].index > actions, `${file}: the blue button is not in the title row`);
    }
  }
});

test('the four kinds and two sizes are drawn with hover, disabled and focus, and nothing fades (Alphire UX 3.2 to 3.6)', () => {
  const sheet = withoutComments(own);
  for (const kind of ['.btn', '.btn-primary', '.btn-save', '.btn-danger']) {
    assert.match(sheet, new RegExp(`${kind.replace('.', '\\.')}:hover`), `${kind} has a hover`);
    assert.match(sheet, new RegExp(`${kind.replace('.', '\\.')}:disabled`), `${kind} has a disabled look`);
  }
  assert.match(sheet, /\.btn:focus-visible\s*\{[^}]*outline:\s*2px solid var\(--focus-ring-color\)/);
  assert.match(sheet, /\.btn\s*\{[^}]*height:\s*var\(--btn-height\)/);
  assert.match(sheet, /\.btn-sm\s*\{[^}]*height:\s*var\(--btn-height-sm\)/);
  // A button is never faded. (The message strip closes by fading, UB-39; that rule is not a button's.)
  for (const [, selector, body] of sheet.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
    if (/\.btn/.test(selector)) assert.doesNotMatch(body, /opacity/, `disabled is a colour, never a fade (${selector.trim()})`);
  }
});

test('the Save and go-ahead buttons are green, Remove is red, the rest are white (Alphire UX 3.2)', () => {
  const green = { 'app/preferences/page.tsx': ['Save as a New Version'], 'app/jobs/new/page.tsx': ['Save Job'], 'app/inbox/page.tsx': ['Pursue'], 'app/proposals/[id]/review/page.tsx': ['Approve This Exact Version', 'I Sent It'], 'app/proposals/[id]/page.tsx': ['Save Draft', 'Save Answer'], 'app/portfolio/page.tsx': ['Save Changes'], 'app/pipeline/page.tsx': ['Save Next Action'] };
  for (const [file, names] of Object.entries(green)) {
    const text = stripped(file);
    for (const name of names) assert.match(text, new RegExp(`btn btn-save"[^>]*>\\s*${name}\\s*<`), `${file}: ${name} is green`);
  }
  assert.match(stripped('app/confirm_dialog.tsx'), /btn btn-danger"[^>]*>\s*Remove\s*</);
  assert.match(stripped('app/confirm_dialog.tsx'), /className="btn"[^>]*>\s*Cancel\s*</);
  assert.match(stripped('app/sign-in/page.tsx'), /btn btn-primary"[^>]*>\s*Sign In\s*</);
  for (const [file, name] of [['app/inbox/page.tsx', 'Pass'], ['app/inbox/page.tsx', 'Revisit'], ['app/layout.tsx', 'Sign Out'], ['app/proposals/[id]/versions/page.tsx', 'Compare'], ['app/pipeline/page.tsx', 'Move']]) {
    assert.match(stripped(file), new RegExp(`className="btn"[^>]*>\\s*${name}\\s*<`), `${file}: ${name} is white`);
  }
  assert.match(read('app/proposals/[id]/review/copy_button.tsx'), /className="btn" data-copy/);
});

/** Every box (not a hidden field) in a file, as its opening tag and where it starts. */
function boxes(text) {
  return [...text.matchAll(/<(input|select|textarea)\b[^>]*?\/?>/g)]
    .filter((m) => !/type="hidden"/.test(m[0]))
    .map((m) => ({ tag: m[0], kind: m[1], at: m.index, checkbox: /type="checkbox"/.test(m[0]) }));
}
const labelled = (text, box) => {
  if (/aria-label=/.test(box.tag)) return true;
  if (text.lastIndexOf('<label', box.at) > text.lastIndexOf('</label>', box.at)) return true;
  const id = box.tag.match(/\sid=(\{[^}]*\}|"[^"]*")/)?.[1];
  return Boolean(id) && text.includes(`htmlFor=${id}`);
};

test('every box has a label that stays on the screen (Alphire UX 6.1)', () => {
  const found = [];
  let seen = 0;
  for (const file of filesUnder('app', /\.tsx$/)) {
    const text = stripped(file);
    for (const box of boxes(text)) {
      seen += 1;
      if (!labelled(text, box)) found.push(`${file}: ${box.tag.slice(0, 80)} has no label`);
    }
  }
  assert.ok(seen >= 25, `the check read ${seen} boxes; the pattern no longer matches the screens`);
  assert.deepEqual(found, []);
  assert.ok(!labelled('<form><input name="x" /></form>', boxes('<form><input name="x" /></form>')[0]), 'the check sees a box with no label');
});

test('a text box or number box is one of the three sizes, and none is as wide as its form (Alphire UX 6.4)', () => {
  const found = [];
  for (const file of filesUnder('app', /\.tsx$/)) {
    const text = stripped(file);
    if (/fill-width|width:\s*100%/.test(text)) found.push(`${file}: a box as wide as its container`);
    for (const box of boxes(text)) {
      if (box.checkbox || box.kind === 'select') continue;
      if (!/className="[^"]*\bw-(?:number|short|long)\b/.test(box.tag)) found.push(`${file}: ${box.tag.slice(0, 80)} is not sized`);
    }
  }
  assert.deepEqual(found, []);
  const sheet = withoutComments(own);
  for (const size of ['number', 'short', 'long']) assert.match(sheet, new RegExp(`\\.w-${size}\\s*\\{[^}]*width:\\s*var\\(--field-w-${size}\\)`));
});

test('one box style: the border, corners, padding and fill of Alphire UX 6.5', () => {
  const rule = withoutComments(own).match(/textarea\s*\{([^}]*)\}/)[1];
  assert.match(rule, /border:\s*1px solid var\(--border-strong\)/);
  assert.match(rule, /border-radius:\s*var\(--radius-input\)/);
  assert.match(rule, /padding:\s*var\(--field-pad-y\) var\(--field-pad-x\)/);
  assert.match(rule, /background:\s*var\(--bg-input\)/);
  assert.match(withoutComments(own), /textarea:focus\s*\{[^}]*border-color:\s*var\(--ink-primary\)/);
});

test('a checkbox sits on the left of its label (Alphire UX 6.7)', () => {
  for (const file of filesUnder('app', /\.tsx$/)) {
    const text = stripped(file);
    for (const m of text.matchAll(/<label[^>]*>([\s\S]*?)<\/label>/g)) {
      if (!/type="checkbox"/.test(m[1])) continue;
      assert.match(m[1].trim(), /^<input[^>]*type="checkbox"/, `${file}: the checkbox is not first in its label`);
    }
  }
});

test('the five ranking weights are one group with their total', () => {
  const page = stripped('app/preferences/page.tsx');
  assert.match(page, /<div className="field-grid">[\s\S]*<WeightsTotal[\s\S]*<\/div>/);
  assert.match(withoutComments(own), /\.field-grid\s*\{[^}]*grid-template-columns:\s*minmax\(var\(--field-label-min\), max-content\)/);
});

test('Final Review ends with the approval, below the text and the answers it approves', () => {
  const page = stripped('app/proposals/[id]/review/page.tsx');
  const button = page.indexOf('Approve This Exact Version');
  assert.ok(button > 0);
  assert.ok(button > page.indexOf('data-review="draft"'), 'Approve comes after the draft');
  assert.ok(button > page.indexOf('data-review="answer"'), 'Approve comes after the answers');
  assert.ok(button > page.indexOf('<h2>Screening Answers</h2>'));
  assert.equal((page.match(/Approve This Exact Version/g) ?? []).length, 1);
  assert.doesNotMatch(page.slice(page.indexOf('<PageTop'), page.indexOf('/>', page.indexOf('<PageTop'))), /actions=/, 'the title row holds no approval');
  assert.match(page, /state\.state !== 'approved' && !block\.blocked \? \(\s*(?:\/\/[^\n]*\n\s*)?<form id="approve-form"/);
  assert.match(read('docs/ALPHIRE_UX.md'), /Exception: Approve This Exact Version/);
});

// ── The last walk (UB-41): nothing left over, every rule accounted for ───

test('no label holds a button or two boxes (Alphire UX 6.8)', () => {
  for (const file of filesUnder('app', /\.tsx$/)) {
    for (const m of stripped(file).matchAll(/<label[^>]*>([\s\S]*?)<\/label>/g)) {
      assert.doesNotMatch(m[1], /<button\b/, `${file}: a label holds a button`);
      assert.ok((m[1].match(/<(?:input|select|textarea)\b/g) ?? []).length <= 1, `${file}: a label holds two boxes`);
    }
  }
});

// Classes the screens build from a word at run time, so the text never spells them out.
const BUILT_AT_RUN_TIME = [/^col-/, /^message-(?:success|error|info)$/];

test('every class app/globals.css defines is used by a screen (no unused style is kept)', () => {
  const classes = new Set([...withoutComments(own).matchAll(/\.([a-zA-Z][\w-]*)/g)].map((m) => m[1]));
  const source = [...filesUnder('app', /\.tsx?$/), ...filesUnder('lib', /\.tsx?$/)].map((f) => read(f)).join('\n');
  const unused = [...classes].filter(
    (name) => !BUILT_AT_RUN_TIME.some((p) => p.test(name)) && !new RegExp(`(?:^|[\\s"'\`.])${name.replace(/-/g, '\\-')}(?![\\w-])`).test(source),
  );
  assert.deepEqual(unused, [], 'delete the style, or use it');
});

test('docs/ALPHIRE_UX.md has a row for every rule of sections 1 to 10, each with what checks it', () => {
  const counts = { 1: 4, 2: 6, 3: 11, 4: 6, 6: 10, 7: 8, 8: 9, 9: 3, 10: 10 };
  const doc = read('docs/ALPHIRE_UX.md');
  const missing = [];
  for (const [section, count] of Object.entries(counts)) {
    for (let n = 1; n <= count; n += 1) if (!new RegExp(`^\\| ${section}\\.${n} \\|`, 'm').test(doc)) missing.push(`${section}.${n}`);
  }
  if (!/^\| 5\.1 to 5\.3 \|/m.test(doc)) missing.push('5.1 to 5.3');
  assert.deepEqual(missing, []);
  for (const m of doc.matchAll(/^\| (\d+\.\d+(?: to \d\.\d)?) \| ([^|]+) \| ([^|]+) \|$/gm)) {
    if (/^\d+\.\d+$/.test(m[1]) && m[0].split('|').length === 5) assert.ok(m[3].trim().length > 10, `${m[1]} says nothing about what checks it`);
  }
});

test('table headings break only between words, sort arrows keep their size, and icon buttons use the small corner (Alphire UX 7.6, 3.8)', () => {
  const css = read('app/globals.css');
  const rule = (selector) => {
    const m = css.match(new RegExp(`^${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{([^}]*)\\}`, 'm'));
    assert.ok(m, `no rule for ${selector}`);
    return m[1];
  };
  assert.match(rule('.data-table th'), /overflow-wrap:\s*normal/, 'a heading must not break inside a word');
  assert.match(rule('.sort-btn svg'), /flex:\s*0 0 auto/, 'a sort arrow must not shrink');
  assert.match(rule('.icon-btn'), /border-radius:\s*var\(--radius-sm\)/, 'an icon button uses the 4px corner');
});

test('an open edit form does not widen the table behind it, and fits a narrow screen (UB-41)', () => {
  const rule = read('app/globals.css').match(/^\.data-table \.row-more details\s*\{([^}]*)\}/m);
  assert.ok(rule, 'no rule for the open form');
  assert.match(rule[1], /contain:\s*inline-size/);
  assert.match(rule[1], /max-width:\s*calc\(100vw/);
});

// Alphire UX 2.7: a border or dividing line holds 4.5 to 1 against every
// background it sits on, and --border-light (the pale grey) is gone.
const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

test('--border-strong holds 4.5 to 1 against every background it sits on, and --border-light is gone (2.7)', () => {
  const tokens = declared(copied);
  assert.ok(!('--border-light' in tokens), '--border-light came back in the copied values');
  assert.ok(!/--border-light/.test(globals), '--border-light is used or defined in app/globals.css: it would draw no border');
  const border = tokens['--border-strong'];
  assert.match(border, /^#[0-9a-f]{6}$/i);
  for (const bg of ['--bg-page', '--bg-surface', '--bg-input', '--bg-hover']) {
    const ratio = contrast(border, tokens[bg]);
    assert.ok(ratio >= 4.5, `--border-strong ${border} is only ${ratio.toFixed(2)} to 1 against ${bg} ${tokens[bg]}`);
  }
  for (const name of ['--btn-secondary-border', '--btn-secondary-disabled-border']) {
    assert.equal(tokens[name], 'var(--border-strong)', `${name} must be the shared dark border`);
  }
});

test('a fieldset has its border set, or the browser draws its own pale groove (2.7)', () => {
  const rule = /\.fieldset-narrow\s*\{[^}]*\}/.exec(globals);
  assert.ok(rule, '.fieldset-narrow is missing from app/globals.css');
  assert.match(rule[0], /border:\s*1px solid var\(--border-strong\)/, '.fieldset-narrow must set a 1px --border-strong border');
});

test('an hr has its own dark line, or the browser draws a pale inset one (2.7)', () => {
  const rule = /(?:^|\n)hr\s*\{[^}]*\}/.exec(globals);
  assert.ok(rule, 'an hr rule is missing from app/globals.css');
  assert.match(rule[0], /border:\s*0/, 'hr must clear the browser border');
  assert.match(rule[0], /border-top:\s*1px solid var\(--border-strong\)/, 'hr must set a 1px --border-strong top line');
});

test('a hovered tile keeps a visible outline: its colour differs from the resting border', () => {
  const rule = /\.tile:hover\s*\{[^}]*\}/.exec(globals);
  assert.ok(rule, '.tile:hover is missing');
  assert.match(rule[0], /border-color:\s*var\(--ink-primary\)/);
});
