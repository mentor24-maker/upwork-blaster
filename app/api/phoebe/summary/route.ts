// Phoebe's one read-only route (UB-31, docs/phoebe-read-key.md): what is
// waiting on Dane, as JSON, opened by her own key (lib/readKey.ts) rather
// than his sign-in.
//
// The gate (lib/gate.ts) lets only a GET with the key through without a
// sign-in, and this route checks the key again itself: no key, a wrong key,
// or no key set up gets an empty 401, whoever is signed in. It reads the
// REAL database through a read-only connection (lib/phoebeSummary.ts), even
// in Demo mode, and writes nothing: no activity line, no log line.
import { buildPhoebeSummary, openRealDatabaseReadOnly } from '../../../../lib/phoebeSummary.ts';
import { hasReadKey } from '../../../../lib/readKey.ts';

export const dynamic = 'force-dynamic';

const refused = (status: number) => new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });

export function GET(request: Request): Response {
  // Next.js answers a HEAD with this handler too; the key opens a GET only.
  if (request.method.toUpperCase() !== 'GET' || !hasReadKey(request)) return refused(401);
  const db = openRealDatabaseReadOnly();
  if (!db) return refused(503);
  try {
    return new Response(JSON.stringify(buildPhoebeSummary(db)), {
      status: 200,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });
  } finally {
    db.close();
  }
}
