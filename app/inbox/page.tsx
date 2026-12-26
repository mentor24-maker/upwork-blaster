import { appDatabase } from '../../lib/app_db.ts';
import { buildInbox, DECISION_LABELS, getDecision, MAX_REASON, type Card } from '../../lib/inbox.ts';
import { getJob, type SavedJob } from '../../lib/jobs.ts';
import { proposalIdsByJob } from '../../lib/draft.ts';
import { PageTop } from '../page_top.tsx';

// Read on every visit: the cards change with each saved job and each decision.
export const dynamic = 'force-dynamic';

const UNKNOWN = <em className="muted">unknown</em>;
const show = (v: string | number | null) => (v === null ? UNKNOWN : String(v));
const jobType = (t: SavedJob['jobType']) => (t === 'fixed' ? 'Fixed price' : t === 'hourly' ? 'Hourly' : UNKNOWN);
const when = (iso: string) =>
  new Date(iso).toLocaleString('en-US', { timeZone: 'America/Denver', dateStyle: 'medium', timeStyle: 'short' });

const ERRORS: Record<string, string> = {
  'bad-decision': 'That button did not say which job or which decision. Nothing was saved.',
  'not-found': 'That job is no longer saved. Nothing was saved.',
  'no-workspace': 'Pursuing it was saved, but its proposal workspace could not be opened. Press Pursue again to retry.',
};

function Buttons({ card }: { card: Card }) {
  const id = String(card.job.id);
  return (
    <form method="post" action="/api/decisions" className="mt-3">
      <input type="hidden" name="id" value={id} />
      <label className="field">
        <span className="field-label">Reason (Optional)</span>
        <input name="reason" maxLength={MAX_REASON} className="w-long" />
      </label>
      <div className="btn-row">
        <button type="submit" name="decision" value="pursue" className="btn btn-save">
          Pursue
        </button>
        <button type="submit" name="decision" value="pass" className="btn">
          Pass
        </button>
        <button type="submit" name="decision" value="revisit" className="btn">
          Revisit
        </button>
      </div>
    </form>
  );
}

function Decision({ card, proposals }: { card: Card; proposals: Map<number, number> }) {
  const d = card.decision;
  if (!d) return null;
  const proposal = proposals.get(card.job.id);
  return (
    <div className="muted">
      <strong>{DECISION_LABELS[d.decision]}</strong> since {when(d.createdAt)} Mountain time
      {d.reason ? <> — “{d.reason}”</> : null}
      {proposal !== undefined && d.decision === 'pursue' ? (
        <>
          {' '}
          · <a href={`/proposals/${proposal}`}>Open its proposal workspace</a>
        </>
      ) : null}
    </div>
  );
}

function Facts({ job }: { job: SavedJob }) {
  return (
    <>
      <div>
        Budget: {show(job.budget)} · Type: {jobType(job.jobType)} · Posted: {show(job.postedAt)} · Connects:{' '}
        {show(job.connectsCost)}
      </div>
      <div>Client: {show(job.client)}</div>
    </>
  );
}

function Title({ job }: { job: SavedJob }) {
  return (
    <a href={job.url} target="_blank" rel="noreferrer noopener">
      {job.title}
    </a>
  );
}

function RankedCard({ card, proposals }: { card: Card; proposals: Map<number, number> }) {
  return (
    <li id={`job-${card.job.id}`} className="card">
      <div className="big-text">
        <strong>
          #{card.rank} · <Title job={card.job} />
        </strong>
      </div>
      <div>
        Fit score: <strong>{card.score}</strong> of 100 · confidence {card.confidence}
      </div>
      <Facts job={card.job} />
      <div>Need: {card.need}</div>
      <div>Best portfolio evidence: {card.portfolioEvidence ?? <em>none of your approved projects matched</em>}</div>
      <div>Biggest unknown: {card.principalUncertainty ?? <em>none</em>}</div>
      <div>Your time it would take: {show(card.humanInvolvement)}</div>
      {card.flags.length > 0 ? (
        <div className="warn-text">To check: {card.flags.join('; ')}</div>
      ) : null}
      <details>
        <summary>Why This Score</summary>
        <ul>
          {card.reasons.map((r) => (
            <li key={r.label}>
              {r.label} (weight {r.weight}): {r.score}
              {r.evidence.length > 0 ? ` — ${r.evidence.join('; ')}` : ' — nothing known, scored in the middle'}
            </li>
          ))}
        </ul>
      </details>
      <Decision card={card} proposals={proposals} />
      <Buttons card={card} />
    </li>
  );
}

export default async function InboxPage({
  searchParams,
}: {
  searchParams: Promise<{ decided?: string | string[]; error?: string | string[] }>;
}) {
  const { decided, error } = await searchParams;
  const db = appDatabase();
  const inbox = buildInbox(db);
  const proposals = proposalIdsByJob(db);
  const done = typeof decided === 'string' && /^\d{1,12}$/.test(decided) ? getDecision(db, Number(decided)) : undefined;
  const doneJob = done ? getJob(db, done.opportunityId) : undefined;
  const problem = typeof error === 'string' && Object.hasOwn(ERRORS, error) ? ERRORS[error] : null;
  const empty = inbox.top.length + inbox.more.length + inbox.excluded.length + inbox.notScored.length + inbox.passed.length === 0;

  return (
    <main>
      <PageTop
        title="Inbox"
        note="Your saved jobs, best fit first."
        actions={
          <a href="/jobs/new" className="btn btn-primary">
            Add a Job
          </a>
        }
      />
      <p>Pursue, Pass or Revisit each one. Passing a job never changes your preferences.</p>
      {done && doneJob ? (
        <p role="status">
          {DECISION_LABELS[done.decision]}: “{doneJob.title}”.
        </p>
      ) : null}
      {problem ? (
        <p role="alert" className="error-text">
          {problem}
        </p>
      ) : null}

      {empty ? (
        <p>
          No jobs saved yet. <a href="/jobs/new">Add a job</a>.
        </p>
      ) : null}

      {inbox.top.length > 0 ? (
        <section>
          <h2>Top {inbox.top.length}</h2>
          <ol className="plain-list">
            {inbox.top.map((c) => (
              <RankedCard key={c.job.id} card={c} proposals={proposals} />
            ))}
          </ol>
        </section>
      ) : null}

      {inbox.more.length > 0 ? (
        <section>
          <h2>More Jobs ({inbox.more.length})</h2>
          <ol className="plain-list">
            {inbox.more.map((c) => (
              <RankedCard key={c.job.id} card={c} proposals={proposals} />
            ))}
          </ol>
        </section>
      ) : null}

      {inbox.excluded.length > 0 ? (
        <section id="excluded">
          <h2>Set Aside by Your Exclusions ({inbox.excluded.length})</h2>
          <p className="muted">Not scored and not ranked: each met one of your hard exclusions.</p>
          <ul className="plain-list">
            {inbox.excluded.map((c) => (
              <li key={c.job.id} id={`job-${c.job.id}`} className="card">
                <strong>
                  <Title job={c.job} />
                </strong>
                {c.exclusions.map((e) => (
                  <div key={e.rule} className="error-text">
                    Excluded by “{e.rule}”: {e.evidence}
                  </div>
                ))}
                <Facts job={c.job} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {inbox.notScored.length > 0 ? (
        <section id="not-scored">
          <h2>Not Scored ({inbox.notScored.length})</h2>
          <ul className="plain-list">
            {inbox.notScored.map((c) => (
              <li key={c.job.id} id={`job-${c.job.id}`} className="card">
                <strong>
                  <Title job={c.job} />
                </strong>
                <div className="error-text">
                  {c.job.scoringProblem ? `Scoring it failed (${c.job.scoringProblem}).` : 'It has not been scored yet.'}
                </div>
                <Facts job={c.job} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {inbox.passed.length > 0 ? (
        <section id="passed">
          <details>
            <summary>
              <strong>Passed ({inbox.passed.length})</strong>
            </summary>
            <p className="muted">Out of the inbox, kept here.</p>
            <ul className="plain-list">
              {inbox.passed.map((c) => (
                <li key={c.job.id} id={`job-${c.job.id}`} className="card">
                  <strong>
                    <Title job={c.job} />
                  </strong>
                  {c.score !== null ? <span className="muted"> · fit score {c.score}</span> : null}
                  <Decision card={c} proposals={proposals} />
                  <form method="post" action="/api/decisions" className="mt-3">
                    <input type="hidden" name="id" value={String(c.job.id)} />
                    <button type="submit" name="decision" value="revisit" className="btn">
                      Bring Back (Revisit)
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          </details>
        </section>
      ) : null}
    </main>
  );
}
