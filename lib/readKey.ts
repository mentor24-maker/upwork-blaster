/**
 * Phoebe's read-only key (UB-31).
 *
 * Phoebe, Dane's assistant app, reads one route, GET /api/phoebe/summary,
 * with a key of her own instead of Dane's sign-in. The key is a long random
 * string Dane makes up and enters in Doppler (project upwork-blaster) as
 * UPWORK_BLASTER_READ_KEY; Phoebe sends the same value as
 * `Authorization: Bearer <key>`.
 *
 * The key opens that one route for GET and nothing else: the gate
 * (lib/gate.ts) checks the path and the method before it asks this file.
 *
 * Like the sign-in (lib/session.ts), it fails shut: no key set, or one too
 * short to be a real random string, and nobody gets in with a key. The key is
 * never written to a log, a page or the repository.
 *
 * Nothing here imports Next.js, so the tests run it directly.
 */

import { createHash, timingSafeEqual } from 'node:crypto';

type Env = Record<string, string | undefined>;

export const READ_KEY_NAME = 'UPWORK_BLASTER_READ_KEY';
/** Phoebe's one route. */
export const PHOEBE_SUMMARY_PATH = '/api/phoebe/summary';
/** A key shorter than this is treated as not set: a made-up random string is far longer. */
export const MIN_READ_KEY_LENGTH = 24;

/** The configured key, or null when it is missing or too short to trust. */
export function readKeyConfig(env: Env = process.env): string | null {
  const key = (env[READ_KEY_NAME] ?? '').trim();
  return key.length >= MIN_READ_KEY_LENGTH ? key : null;
}

/** The key out of an `Authorization: Bearer <key>` header, or undefined. */
export function bearerKey(request: Request): string | undefined {
  const header = request.headers.get('authorization');
  if (!header) return undefined;
  const match = /^Bearer[ \t]+(\S+)[ \t]*$/i.exec(header);
  return match ? match[1] : undefined;
}

/** Whether this request carries the configured read key, compared in constant time. */
export function hasReadKey(request: Request, env: Env = process.env): boolean {
  const expected = readKeyConfig(env);
  const given = bearerKey(request);
  if (!expected || !given) return false;
  // Hash both first, so the comparison takes the same time whatever their lengths.
  const a = createHash('sha256').update(given, 'utf8').digest();
  const b = createHash('sha256').update(expected, 'utf8').digest();
  return timingSafeEqual(a, b);
}
