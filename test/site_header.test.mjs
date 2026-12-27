import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (...p) => readFileSync(join(repo, ...p), 'utf8');
const header = read('app', 'site_header.tsx');
const css = read('app', 'globals.css');

test('the header shows the wordmark picture inside the link to Home', () => {
  assert.match(header, /import wordmark from '\.\/wordmark\.png'/);
  assert.match(header, /<a className="brand" href="\/">\s*<img [^>]*alt="Upwork Blaster"/);
  assert.doesNotMatch(header, /<a className="brand" href="\/">\s*Upwork Blaster\s*<\/a>/, 'the plain text name is gone');
});

test('the wordmark copy is a see-through PNG shaped 800 to 125 and sharp at 36 pixels', () => {
  const png = readFileSync(join(repo, 'app', 'wordmark.png'));
  assert.deepEqual([...png.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 'a PNG file');
  const width = png.readUInt32BE(16);
  const height = png.readUInt32BE(20);
  assert.equal(png[25], 6, 'colour type 6: red, green, blue and see-through');
  assert.ok(height >= 72, 'at least twice the 36 pixel display height');
  assert.ok(Math.abs(width / height - 800 / 125) < 0.02, 'not stretched');
  assert.match(header, /width=\{230\} height=\{36\}/, 'shown 36 tall, 230 wide');
});

test('the logo green is a named value in Upwork Blaster\'s own section', () => {
  const own = css.split("Upwork Blaster's own values and styles")[1];
  assert.match(own, /--ub-brand-green:\s*#087603;/);
});

test('the header fades from the white page colour to the logo green, left to right', () => {
  assert.match(css, /\.site-header \{[^}]*background:\s*linear-gradient\(to right, var\(--bg-page\), var\(--ub-brand-green\)\)/);
});

test('menu links are black, the open section is bold with a black underline', () => {
  assert.match(css, /\.site-nav a \{[^}]*color:\s*var\(--ink-primary\)/);
  assert.match(css, /\.site-nav a\[aria-current\] \{[^}]*font-weight:\s*700;[^}]*border-bottom-color:\s*var\(--ink-primary\)/);
});

test('the keyboard focus ring stays visible on the green end', () => {
  assert.match(css, /\.site-header :focus-visible \{[^}]*outline-color/);
});

test('the white buttons in the header get the white ring too, not their own blue one', () => {
  assert.match(css, /\.site-header \.btn:focus-visible \{[^}]*outline-color:\s*var\(--bg-page\)/);
});
