import { notFound } from 'next/navigation';
import { appDatabase } from '../../../lib/app_db.ts';
import { approvalState } from '../../../lib/approval.ts';
import { KIND_LABELS, proposalFlags } from '../../../lib/claimCheck.ts';
import { getProposal, MAX_ANSWER, MAX_DRAFT, MAX_QUESTION, unanswered } from '../../../lib/draft.ts';
import { getJob, type SavedJob } from '../../../lib/jobs.ts';
import { getEntry } from '../../../lib/portfolio.ts';
import { versionCount as countVersions } from '../../../lib/proposalVersions.ts';
import { latestSent } from '../../../lib/sent.ts';
import { PageTop } from '../../page_top.tsx';

// Read on every visit: the draft and the answers change.
export const dynamic = 'force-dynamic';

const UNKNOWN = <em className="muted">unknown</em>;
const show = (v: string | number | null) => (v === null ? UNKNOWN : String(v));
const jobType = (t: SavedJob['jobType']) => (t === 'fixed' ? 'Fixed price' : t === 'hourly' ? 'Hourly' : UNKNOWN);
const when = (iso: string) =>
  new Date(iso).toLocaleString('en-US', { timeZone: 'America/Denver', dateStyle: 'medium', timeStyle: 'short' });

const ERRORS: Record<string, string> = {
  'bad-form': 'That form did not say what to save, or what was typed is too long. Nothing was saved.',
  'too-many': 'Nothing was added: a proposal can hold at most 20 questions.',
};
const SAVED: Record<string, string> = {
  answer: 'Answer saved.',
  question: 'Question added.',
  draft: 'Draft saved. The claim check found nothing unproven in it.',
  'draft-flagged': 'Draft saved. The claim check flagged something in it: see below.',
};
const pick = (table: Record<string, string>, v: string | string[] | undefined) =>
  typeof v === 'string' && Object.hasOwn(table, v) ? table[v] : null;

export default async function ProposalPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string | string[]; error?: string | string[] }>;
}) {
  const { id } = await params;
  const { saved, error } = await searchParams;
  if (!/^\d{1,12}$/.test(id)) notFound();
  const db = appDatabase();
  const proposal = getProposal(db, Number(id));
  const job = proposal ? getJob(db, proposal.opportunityId) : undefined;
  if (!proposal || !job) notFound();
  const evidence = proposal.evidenceIds.map((e) => getEntry(db, e)?.project ?? `entry ${e} (since removed)`);
  const open = proposal.questions.filter(unanswered).length;
  // The claim check (lib/claimCheck.ts), worked out afresh on every visit.
  const flags = proposalFlags(db, proposal.id);
  const approval = approvalState(db, proposal.id);
  const sent = latestSent(db, proposal.id);
  const versionCount = countVersions(db, proposal.id);
  const done = pick(SAVED, saved);
  const problem = pick(ERRORS, error);

  return (
    <main>
      <PageTop
        title="Proposal"
        trail={[{ label: 'Inbox', href: '/inbox' }]}
        note="Edit the draft and answer the screening questions here."
        actions={
          <a href={`/proposals/${proposal.id}/review`} className="btn btn-primary">
            {approval.state === 'approved' ? 'Copy It and Mark It Sent' : 'Final Review and Approval'}
          </a>
        }
      />
      <p role="note" className="banner warn">
        <strong>A draft only.</strong> Nothing has been sent to Upwork or anywhere else. The app never sends a proposal: you
        copy it into Upwork yourself.
      </p>
      {done ? <p role="status">{done}</p> : null}
      <p id="approval-state" data-approval={approval.state}>
        {approval.state === 'approved' ? (
          <strong className="ok-text">✓ Approved by you {when(approval.approval.approvedAt)} Mountain time.</strong>
        ) : approval.state === 'cancelled' ? (
          <strong className="error-text">Your approval is gone: {approval.why}.</strong>
        ) : approval.state === 'on-hold' ? (
          <strong className="error-text">Your approval is on hold: something now blocks it.</strong>
        ) : (
          <span className="muted">Not approved yet.</span>
        )}{' '}
      </p>
      {sent ? (
        <p data-sent="by-dane">
          <strong>Sent by Dane</strong> (you said so) {when(sent.confirmedAt)} Mountain time. The app sent nothing.
        </p>
      ) : null}
      <p>
        <a id="version-history" href={`/proposals/${proposal.id}/versions`}>
          Version History ({versionCount})
        </a>
      </p>
      {problem ? (
        <p role="alert" className="error-text">
          {problem}
        </p>
      ) : null}

      <div className="two-columns">
        <section id="job" className="column">
          <h2 className="card-title">The Job</h2>
          <p>
            <strong>
              <a href={job.url} target="_blank" rel="noreferrer noopener">
                {job.title}
              </a>
            </strong>
          </p>
          <div>
            Budget: {show(job.budget)} · Type: {jobType(job.jobType)} · Posted: {show(job.postedAt)} · Connects:{' '}
            {show(job.connectsCost)}
          </div>
          <div>Client: {show(job.client)}</div>
          <hr />
          <pre className="prose">{job.description}</pre>
        </section>

        <section id="draft" className="column">
          <h2 className="card-title">The Draft</h2>
          {proposal.draft !== null ? (
            <>
              {flags.length > 0 ? (
                <div
                  id="claim-flags"
                  role="alert"
                  className="banner error list-item-gap"
                >
                  <strong className="error-text" data-flag="blocks-approval">
                    ⚑ Blocks approval: {flags.length} claim{flags.length === 1 ? '' : 's'} you cannot back up yet
                  </strong>
                  <ol className="list-indent">
                    {flags.map((f, i) => (
                      <li key={i} data-claim={f.kind} className="list-item-gap slim">
                        <strong>{KIND_LABELS[f.kind]}:</strong> “{f.sentence}”
                        <div className="muted">{f.why}</div>
                      </li>
                    ))}
                  </ol>
                  <p className="muted flush-bottom">Fix the sentence and save; the flag clears when the claim can be backed up.</p>
                </div>
              ) : (
                <p id="claim-flags" role="status" className="muted">
                  Claim check: nothing unproven found (unfinished work shown as delivered, unapproved work, or a number with no
                  source).
                </p>
              )}
              <form method="post" action="/api/proposals">
                <input type="hidden" name="proposal" value={String(proposal.id)} />
                <input type="hidden" name="action" value="edit-draft" />
                <label className="field">
                  <span className="field-label">Draft Proposal</span>
                  <textarea
                    name="draft"
                    rows={16}
                    required
                    maxLength={MAX_DRAFT}
                    defaultValue={proposal.draft}
                    className="w-long"
                  />
                </label>
                <button type="submit" className="btn btn-save">
                  Save Draft
                </button>
              </form>
              <hr />
              <p className="muted">
                {proposal.editedAt ? `Edited by you ${when(proposal.editedAt)} Mountain time. ` : null}
                {proposal.editedAt ? 'First written' : 'Written'} by the AI{' '}
                {proposal.draftedAt ? `${when(proposal.draftedAt)} Mountain time` : null}, from the job and only your
                portfolio entries approved for use:{' '}
                {evidence.length > 0 ? evidence.join('; ') : 'none were approved, so it cites no past work'}.
              </p>
            </>
          ) : (
            <>
              <p className="error-text">
                No draft yet{proposal.draftProblem ? `: ${proposal.draftProblem}` : '.'}
              </p>
              <form method="post" action="/api/proposals">
                <input type="hidden" name="proposal" value={String(proposal.id)} />
                <input type="hidden" name="action" value="retry-draft" />
                <button type="submit" className="btn">
                  Write the Draft Again
                </button>
              </form>
            </>
          )}
        </section>
      </div>

      <section id="questions" className="mt-6 narrow">
        <h2>Screening Questions</h2>
        {proposal.questions.length === 0 ? (
          <p className="muted">None found in the post. If the job asks any, add them below.</p>
        ) : (
          <p className={open > 0 ? 'warn-text' : 'muted'}>
            {open > 0 ? `${open} of ${proposal.questions.length} still need an answer.` : 'Every question has an answer.'}
          </p>
        )}
        <ol>
          {proposal.questions.map((q) => (
            <li key={q.id} id={`q-${q.id}`} className="list-item-gap">
              <div>
                {q.question}{' '}
                {unanswered(q) ? (
                  <strong className="warn-text" data-flag="needs-answer">
                    ⚑ Needs an answer
                  </strong>
                ) : null}
              </div>
              <form method="post" action="/api/proposals">
                <input type="hidden" name="proposal" value={String(proposal.id)} />
                <input type="hidden" name="action" value="answer" />
                <input type="hidden" name="question_id" value={String(q.id)} />
                <label className="field">
                  <span className="field-label">Your Answer</span>
                  <textarea name="answer" rows={3} maxLength={MAX_ANSWER} defaultValue={q.answer ?? ''} className="w-long" />
                </label>
                <button type="submit" className="btn btn-save">
                  Save Answer
                </button>
              </form>
            </li>
          ))}
        </ol>
        <form method="post" action="/api/proposals">
          <input type="hidden" name="proposal" value={String(proposal.id)} />
          <input type="hidden" name="action" value="add-question" />
          <label className="field">
            <span className="field-label">Add a Question the Job Asks</span>
            <input name="question" maxLength={MAX_QUESTION} className="w-long" />
          </label>
          <button type="submit" className="btn btn-save">
            Add
          </button>
        </form>
      </section>
    </main>
  );
}
