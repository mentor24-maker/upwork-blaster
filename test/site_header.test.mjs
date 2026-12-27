import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (...p) => readFileSync(join(repo, ...p), 'utf8');
const header = read('app', 'site_header.tsx');
const css = read('app', 'globals.css');

test('the header shows the wordmark picture inside the link to Home', () => {
  assert.match(header, /import wordmark from '\.\/wordmark\.png'/);
  assert.match(header, /<a className="brand" href="\/">\s*<img [^>]*alt="Upwork Blaster"/);
  assert.doesNotMatch(header, /<a className="brand" href="\/">\s*Upwork Blaster\s*<\/a>/, 'the plain text name is gone');
});

test('the small wordmark copy keeps its see-through background and is sharp at 36 pixels', async () => {
  const meta = await sharp(join(repo, 'app', 'wordmark.png')).metadata();
  assert.equal(meta.format, 'png');
  assert.equal(meta.hasAlpha, true);
  assert.ok(meta.height >= 72, 'at least twice the 36 pixel display height');
  assert.ok(Math.abs(meta.width / meta.height - 1943 / 292) < 0.02, 'cropped to the drawing, not stretched');
  const { data } = await sharp(join(repo, 'app', 'wordmark.png')).raw().toBuffer({ resolveWithObject: true });
  assert.equal(data[3], 0, 'the corner is see-through');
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
