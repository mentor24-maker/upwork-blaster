// Saved Jobs' Score Again buttons post here (UB-43). It scores one saved job
// again from the fields already saved, with the preferences in force: no AI,
// no cost. It adds a score row and changes nothing else about the job: not a
// decision, a proposal, or a Pipeline place. The gate (lib/gate.ts) has
// already refused a signed-out request, and this route checks the sign-in
// again itself. Demo Mode reaches the demo data only, because appDatabase()
// opens whichever database the mode names.
import { appDatabase } from '../../../lib/app_db.ts';
import { redirect } from '../../../lib/gate.ts';
import { scoreAgain } from '../../../lib/score.ts';
import { isSignedIn } from '../../../lib/session.ts';

export async function POST(request: Request): Promise<Response> {
  if (!isSignedIn(request)) return new Response(null, { status: 401, headers: { 'Cache-Control': 'no-store' } });
  let id: FormDataEntryValue | null = null;
  try {
    id = (await request.formData()).get('id');
  } catch {
    // fall through: no job named
  }
  if (typeof id !== 'string' || !/^\d{1,12}$/.test(id)) return redirect('/jobs?error=bad-score', 303);
  let out: ReturnType<typeof scoreAgain>;
  try {
    out = scoreAgain(appDatabase(), Number(id));
  } catch (err) {
    // Even recording the failure failed (database locked, disk full): say so in plain words.
    console.error(`Score Again for job ${id} could not be saved:`, err instanceof Error ? err.message : err);
    return redirect(`/jobs?error=score-not-saved#job-${id}`, 303);
  }
  if (out.result === 'not-found') return redirect('/jobs?error=not-found', 303);
  const here = `scored=${id}&was=${out.was}`;
  if (out.result === 'failed') return redirect(`/jobs?${here}&error=score-failed#job-${id}`, 303);
  return redirect(`/jobs?${here}&now=${out.now}#job-${id}`, 303);
}
