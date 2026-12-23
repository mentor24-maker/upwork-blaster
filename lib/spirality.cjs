'use strict';

/**
 * Where Spirality's code is on this machine (SP-584).
 *
 * WHY THIS EXISTS
 * Upwork Blaster used to carry its own copy of Spirality's ticket door in
 * `loop/`, copied at a fixed commit (b1600f2). Its lanes have run from
 * Spirality's own folder since PR #33, but the copy stayed behind and fell
 * so far back that it refused a setting every newer Spirality knows
 * (`usageLimitSleep`, UB-36). Copied from PressPlay's file of the same name
 * (PressPlay SP-584) by Spirality SP-703: `npm run clickup` and
 * `npm run doctor` now run Spirality's own door, found here, so a fix made
 * in Spirality is in force here without a re-copy. Only the settings reader
 * (`loop/lib/projectConfig.mjs`) is still copied, because the app's own
 * shell scripts and GitHub's checks need it without Spirality.
 *
 * WHERE IT LOOKS, in order:
 *   1. SPIRALITY_DIR, when set. GitHub's checks set it to the copy of
 *      Spirality they download at the release named in `.spirality-release`.
 *   2. The release Upwork Blaster's lanes ran last, on this machine: Spirality's
 *      runner keeps one folder per release under `<logDir>/releases/` and
 *      writes the name Upwork Blaster ran last into `last-upwork-blaster`. That folder
 *      is never tidied away while it is the one a project ran last, so this
 *      is exactly the code the lanes are running.
 *   3. Spirality's own checkout, `~/WebApps/spirality` (its main, newer than
 *      any release). Said so in `how`, never passed off as the release.
 *   4. Nothing: THROWS, naming what to do. A missing Spirality is never read
 *      as "no tickets" or "no links".
 *
 * Upwork Blaster keeps no `.spirality-release`: its GitHub checks need no
 * Spirality. `pinnedRelease` is kept so this file stays the same as
 * PressPlay's apart from names.
 */

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const REPO_ROOT = path.resolve(__dirname, '..');
const PIN_FILE = '.spirality-release';
const RELEASE_RE = /^release-[1-9]\d*$/;
const SPIRALITY_REPO = 'mentor24-maker/spirality';
/** A file every Spirality this code can use carries. */
const PROBE = path.join('lib', 'clickupTicketLink.js');

const expandHome = (v, home = os.homedir()) => (/^~(\/|$)/.test(v) ? v.replace(/^~/, home) : v);

function readJson(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; }
}

/** The release named in `.spirality-release`. THROWS when it is missing or not a release name. */
function pinnedRelease(root = REPO_ROOT) {
  const file = path.join(root, PIN_FILE);
  let text;
  try { text = fs.readFileSync(file, 'utf8'); } catch (err) {
    throw new Error(`${file}: could not be read (${err.code || err.message}). It names the Spirality release Upwork Blaster's GitHub checks download.`);
  }
  const name = text.split('\n').map((l) => l.trim()).find((l) => l && !l.startsWith('#')) || '';
  if (!RELEASE_RE.test(name)) throw new Error(`${file}: "${name}" is not a Spirality release name (release-<n>).`);
  return name;
}

/** `<logDir>/releases`, or SPIRALITY_RELEASES_DIR (Spirality's own override for the same folder). */
function releasesDir(env = process.env, root = REPO_ROOT) {
  if (env.SPIRALITY_RELEASES_DIR) return expandHome(env.SPIRALITY_RELEASES_DIR);
  const config = readJson(path.join(root, 'spirality.project.json')) || {};
  return path.join(expandHome(config.logDir || '~/loop-logs'), 'releases');
}

/** The release Upwork Blaster's lanes ran last on this machine, or '' when none is recorded. */
function laneRelease(env = process.env, root = REPO_ROOT) {
  const config = readJson(path.join(root, 'spirality.project.json')) || {};
  const slug = config.projectSlug || config.productSlug || 'upwork-blaster';
  try {
    const name = fs.readFileSync(path.join(releasesDir(env, root), `last-${slug}`), 'utf8').trim();
    return RELEASE_RE.test(name) ? name : '';
  } catch { return ''; }
}

const usable = (dir) => Boolean(dir) && fs.existsSync(path.join(dir, PROBE));

/**
 * `{ dir, how, release }`: the Spirality folder to read, how it was found, and
 * the release it is ('' for a checkout of main). THROWS when there is none.
 */
function locate({ env = process.env, root = REPO_ROOT, home = os.homedir() } = {}) {
  if (env.SPIRALITY_DIR) {
    const dir = path.resolve(expandHome(env.SPIRALITY_DIR, home));
    if (!usable(dir)) throw new Error(`SPIRALITY_DIR names ${dir}, which holds no Spirality (no ${PROBE}).`);
    return { dir, how: 'SPIRALITY_DIR', release: env.SPIRALITY_RELEASE || '' };
  }
  const release = laneRelease(env, root);
  const rdir = releasesDir(env, root);
  if (release && fs.existsSync(path.join(rdir, `.ready-${release}`)) && usable(path.join(rdir, release))) {
    return { dir: path.join(rdir, release), how: `the release Upwork Blaster's lanes run (${release})`, release };
  }
  const checkout = path.join(home, 'WebApps', 'spirality');
  if (usable(checkout)) {
    return { dir: checkout, how: "Spirality's own checkout (its main, not a release: no release folder for Upwork Blaster's lanes on this machine)", release: '' };
  }
  throw new Error([
    "Upwork Blaster could not find Spirality's code on this machine, and needs it (the ticket door and the helpers loop/ used to copy).",
    `Looked for: SPIRALITY_DIR (not set); the release Upwork Blaster's lanes ran last under ${rdir} (${release || 'none recorded'}); a checkout at ${checkout} (none).`,
    `Fix: clone https://github.com/${SPIRALITY_REPO} to ${checkout}, or set SPIRALITY_DIR to a copy of it.`,
  ].join('\n'));
}

let cached;
/** The Spirality folder, found once per process. */
function spiralityDir() {
  if (!cached) cached = locate();
  return cached.dir;
}

/** The absolute path of a file in Spirality's folder (`lib/trackerBus.js`). */
function spiralityPath(...parts) {
  return path.join(spiralityDir(), ...parts);
}

/** require() a Spirality file by its path inside Spirality (`lib/trackerBus.js`). */
function requireSpirality(rel) {
  // eslint-disable-next-line global-require, import/no-dynamic-require
  return require(spiralityPath(rel));
}

module.exports = {
  REPO_ROOT,
  PIN_FILE,
  RELEASE_RE,
  SPIRALITY_REPO,
  pinnedRelease,
  releasesDir,
  laneRelease,
  locate,
  spiralityDir,
  spiralityPath,
  requireSpirality,
};
