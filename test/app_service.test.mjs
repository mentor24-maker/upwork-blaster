import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(readFileSync(join(repo, 'spirality.project.json'), 'utf8'));
const plist = execFileSync('bash', [join(repo, 'scripts/install_app_service.sh'), '--print-plist'], {
  encoding: 'utf8',
});

// The value after <key>name</key>, whatever element holds it.
const valueOf = (name) => {
  const m = plist.match(new RegExp(`<key>${name}</key>\\s*<(\\w+)\\s*/?>([^<]*)`));
  assert.ok(m, `the plist has no ${name}`);
  return m[1] === 'string' || m[1] === 'integer' ? m[2] : m[1];
};

test('the service is labelled beside the loop jobs and serves this checkout', () => {
  assert.equal(valueOf('Label'), `${config.launchdPrefix}.app`);
  assert.equal(valueOf('WorkingDirectory'), repo);
  assert.match(plist, new RegExp(`<string>${repo}/scripts/run_app.sh</string>`));
  assert.doesNotMatch(plist, /@@\w+@@/, 'every placeholder is filled in');
});

test('it runs on port 4280 and comes back after a crash or a reboot', () => {
  assert.equal(valueOf('APP_PORT'), '4280');
  assert.equal(valueOf('RunAtLoad'), 'true');
  assert.equal(valueOf('KeepAlive'), 'true');
});

test("its log goes in the project's log folder", () => {
  const logDir = config.logDir.replace(/^~/, homedir());
  const log = join(logDir, `${config.projectSlug}-app.log`);
  assert.equal(valueOf('StandardOutPath'), log);
  assert.equal(valueOf('StandardErrorPath'), log);
});

test('verify runs the type check and the build before the tests', () => {
  const pkg = JSON.parse(readFileSync(join(repo, 'package.json'), 'utf8'));
  assert.match(pkg.scripts.verify, /^npm run typecheck && npm run build && node --test$/);
  assert.match(pkg.scripts.typecheck, /tsc --noEmit/);
});

// The home page sends a visitor who is not signed in on to /sign-in (UB-32:
// the check missed that, and said NO about an app that was running fine).
// The check looks for a marker in the served page. If the marker and the real
// app ever disagree, --status would say NO about a healthy app.
test('the answers check looks for the title that app/layout.tsx sets', () => {
  const script = readFileSync(join(repo, 'scripts/install_app_service.sh'), 'utf8');
  const marker = script.match(/grep -q '([^']+)'/)[1];
  const layout = readFileSync(join(repo, 'app/layout.tsx'), 'utf8');
  const title = layout.match(/title:\s*'([^']+)'/)[1];
  assert.equal(marker, `<title>${title}</title>`);
});

test('--status follows the sign-in redirect before it says whether the app answers', async () => {
  const { createServer } = await import('node:http');
  const { execFile } = await import('node:child_process');
  const server = createServer((req, res) => {
    if (req.url === '/sign-in') {
      res.writeHead(200, { 'content-type': 'text/html' });
      res.end('<html><head><title>Upwork Blaster</title></head><body><h1>Sign In</h1></body></html>');
    } else {
      res.writeHead(307, { location: '/sign-in' });
      res.end();
    }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const url = `http://127.0.0.1:${server.address().port}/`;
    const out = await new Promise((resolve, reject) =>
      execFile('bash', [join(repo, 'scripts/install_app_service.sh'), '--status'],
        { encoding: 'utf8', env: { ...process.env, APP_CHECK_URL: url } },
        (err, stdout) => (err ? reject(err) : resolve(stdout))),
    );
    assert.match(out, /^answers: {2}yes/m);
  } finally {
    server.close();
  }
});
