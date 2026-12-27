// The lanes restart the app after a merge only when a path under
// `server.watch` in spirality.project.json changed. A file the app loads that
// is missing from the list would leave the app on old code, with no warning.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(join(repo, path), 'utf8');
const { server } = JSON.parse(read('spirality.project.json'));
const watched = (path) => server.watch.some((w) => (w.endsWith('/') ? path.startsWith(w) : path === w));

test('the server the lanes restart is the app service, on its port', () => {
  const template = read('scripts/app_service.plist.template');
  assert.equal(server.job, 'app');
  assert.match(read('scripts/install_app_service.sh') + template, new RegExp(`\\b${server.port}\\b`));
});

test('every file the app imports is watched', () => {
  const sources = ['app', 'lib']
    .flatMap((dir) => readdirSync(join(repo, dir), { recursive: true }).map((f) => join(dir, f)))
    .filter((f) => /\.(tsx?|cjs|mjs)$/.test(f))
    .concat('proxy.ts', 'next.config.ts', 'scripts/db.ts');
  let seen = 0;
  for (const source of sources) {
    assert.ok(watched(source), `${source} is not under server.watch`);
    for (const [, target] of read(source).matchAll(/(?:from|import|import\(|require\()\s*['"]((?:\.{1,2}|@)\/[^'"]+)['"]/g)) {
      const path = target.startsWith('@/') ? target.slice(2) : relative(repo, join(repo, dirname(source), target));
      seen += 1;
      assert.ok(watched(path), `${source} imports ${path}, which is not under server.watch`);
    }
  }
  assert.ok(seen > 50, `only ${seen} imports found: the search is broken`);
});
