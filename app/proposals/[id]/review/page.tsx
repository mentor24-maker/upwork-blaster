import { notFound } from 'next/navigation';
import { appDatabase } from '../../../../lib/app_db.ts';
import { approvalState, fingerprintOf, reviewBlock } from '../../../../lib/approval.ts';
import { KIND_LABELS } from '../../../../lib/claimCheck.ts';
import { getProposal, unanswered } from '../../../../lib/draft.ts';
import { getJob } from '../../../../lib/jobs.ts';
import { copyText, latestSent } from '../../../../lib/sent.ts';
import { PageTop } from '../../../page_top.tsx';
import { CopyButton } from './copy_button.tsx';

// The final review screen (task 3.3, hand-off §5D): exactly what Dane would
// send, every screening answer, anything unresolved, and the one button that
// approves this exact version. Once approved, the Copy buttons and "I sent
// it" (task 3.4, hand-off §13.11): Dane sends it in Upwork himself. Read on every visit: approval is worked out
// afresh from what the proposal says now.
export const dynamic = 'force-dynamic';

const when = (iso: string) =>
  new Date(iso).toLocaleString('en-US', { timeZone: 'America/Denver', dateStyle: 'medium', timeStyle: 'short' });

const ERRORS: Record<string, string> = {
  'bad-form': 'That approval did not say which version it was for. Nothing was approved.',
  changed:
    'Nothing was approved: the proposal changed after this screen was opened, so the version you clicked on is not the one saved. Read it again below.',
  blocked: 'Nothing was approved: something below still blocks approval.',
  'not-approved': 'Nothing was marked sent: this proposal is not approved right now, so there is no approved version to have sent.',
  'changed-sent':
    'Nothing was marked sent: the proposal changed after this screen was opened, so the version you clicked on is not the one approved now.',
};
const DONE: Record<string, string> = {
  approved: 'Approved. This exact version is the one you will send.',
  already: 'This exact version was already approved. Nothing changed.',
  sent: 'Marked as sent by you. The app sent nothing; this records your word that you sent it in Upwork.',
  'already-sent': 'You had already marked this version as sent. Nothing changed.',
};
const pick = (table: Record<string, string>, v: string | string[] | undefined) =>
  typeof v === 'string' && Object.hasOwn(table, v) ? table[v] : null;

export default async function ReviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ done?: string | string[]; error?: string | string[] }>;
}) {
  const { id } = await params;
  const { done, error } = await searchParams;
  if (!/^\d{1,12}$/.test(id)) notFound();
  const db = appDatabase();
  const proposal = getProposal(db, Number(id));
  const job = proposal ? getJob(db, proposal.opportunityId) : undefined;
  if (!proposal || !job) notFound();
  const block = reviewBlock(db, proposal.id);
  const state = approvalState(db, proposal.id);
  const fingerprint = fingerprintOf(proposal);
  const ok = pick(DONE, done);
  const problem = pick(ERRORS, error);
  const workspace = `/proposals/${proposal.id}`;
  // Offered only while this exact version is approved (lib/sent.ts).
  const toCopy = copyText(db, proposal.id);
  const sent = latestSent(db, proposal.id);
  const sentThisVersion = sent !== undefined && state.state === 'approved' && sent.approvalId === state.approval.id;

  return (
    <main className="narrow">
      <PageTop
        title="Final Review"
        trail={[
          { label: 'Inbox', href: '/inbox' },
          { label: 'Proposal', href: workspace },
        ]}
        note={<>For: {job.title}</>}
      />
      <p role="note" className="banner warn">
        <strong>Nothing is sent from here.</strong> Approving records that this exact text and these exact answers are the
        version you will copy into Upwork yourself. Any change afterwards cancels the approval.
      </p>
      {ok ? <p role="status">{ok}</p> : null}
      {problem ? (
        <p role="alert" className="error-text">
          {problem}
        </p>
      ) : null}

      <section id="approval" className="my-5">
        {state.state === 'approved' ? (
          <p data-approval="approved" role="status" className="banner ok">
            <strong>✓ Approved</strong> by you {when(state.approval.approvedAt)} Mountain time. What is shown below is exactly
            what you approved.
          </p>
        ) : state.state === 'cancelled' ? (
          <p data-approval="cancelled" role="alert" className="banner error">
            <strong>Your approval is gone.</strong> You approved this proposal {when(state.approval.approvedAt)} Mountain
            time, but {state.why}
            {state.approval.cancelledAt ? ` (${when(state.approval.cancelledAt)} Mountain time)` : ''}. Read it again and
            approve this version if it is the one you will send.
          </p>
        ) : state.state === 'on-hold' ? (
          <p data-approval="on-hold" role="alert" className="banner error">
            <strong>Your approval is on hold.</strong> The words are the ones you approved{' '}
            {when(state.approval.approvedAt)} Mountain time, but something below now blocks approval. Until it is fixed,
            this proposal is not approved.
          </p>
        ) : (
          <p data-approval="none" className="muted">
            Not approved yet.
          </p>
        )}
      </section>

      {sent ? (
        <p data-sent="by-dane" role="status" className="banner info">
          <strong>Sent by Dane</strong> (you said so) {when(sent.confirmedAt)} Mountain time. The app sent nothing.
          {sentThisVersion ? null : ' What you sent was an earlier approved version; the proposal has changed since.'}
          {' '}
          <a href={`/pipeline#job-${proposal.id}`}>Track it on the Pipeline</a>
        </p>
      ) : null}

      {toCopy && state.state === 'approved' ? (
        <section id="send" className="my-5 box">
          <h2 className="flush-top">Send It Yourself in Upwork</h2>
          <p className="muted">
            Copy the text and each answer, paste them into the proposal on Upwork, send it there, then come back and press
            “I sent it”.
          </p>
          <p>
            <CopyButton text={toCopy.draft} label="Proposal Text" proposal={proposal.id} part="text" />
          </p>
          {toCopy.answers.map((a, i) => (
            <p key={i}>
              <CopyButton text={a.answer} label={`Answer ${i + 1}`} proposal={proposal.id} part={`answer-${i + 1}`} /> <span className="muted">({a.question})</span>
            </p>
          ))}
          {sentThisVersion ? null : (
            <form method="post" action="/api/sent">
              <input type="hidden" name="proposal" value={String(proposal.id)} />
              <input type="hidden" name="action" value="sent" />
              <input type="hidden" name="fingerprint" value={state.approval.fingerprint} />
              <button type="submit" className="btn btn-save">
                I Sent It
              </button>
            </form>
          )}
        </section>
      ) : null}

      <section id="unresolved" className="my-5">
        <h2>Unresolved</h2>
        {block.blocked ? (
          <div role="alert" className="banner error">
            <strong className="error-text" data-flag="blocks-approval">
              ⚑ Blocks approval
            </strong>
            <ul className="list-indent">
              {block.reasons.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
            {block.flags.length > 0 ? (
              <ol className="list-indent">
                {block.flags.map((f, i) => (
                  <li key={i} data-claim={f.kind} className="list-item-gap slim">
                    <strong>{KIND_LABELS[f.kind]}:</strong> “{f.sentence}”<div className="muted">{f.why}</div>
                  </li>
                ))}
              </ol>
            ) : null}
            <p className="muted flush-bottom">
              Fix these in the <a href={workspace}>workspace</a>, then come back here to approve.
            </p>
          </div>
        ) : (
          <p className="muted">Nothing: the claim check found nothing unproven, and every screening question has an answer.</p>
        )}
      </section>

      <section id="text" className="my-5">
        <h2>The Exact Text You Would Send</h2>
        <div className="box">
          {proposal.draft !== null ? (
            <pre className="prose" data-review="draft">
              {proposal.draft}
            </pre>
          ) : (
            <p className="error-text flush-bottom">There is no draft yet.</p>
          )}
        </div>
      </section>

      <section id="answers" className="my-5">
        <h2>Screening Answers</h2>
        {proposal.questions.length === 0 ? (
          <p className="muted">This job has no screening questions.</p>
        ) : (
          <ol>
            {proposal.questions.map((q) => (
              <li key={q.id} className="list-item-gap slim">
                <div>
                  <strong>{q.question}</strong>
                </div>
                {unanswered(q) ? (
                  <strong className="warn-text" data-flag="needs-answer">
                    ⚑ No answer yet
                  </strong>
                ) : (
                  <pre className="prose" data-review="answer">
                    {q.answer}
                  </pre>
                )}
              </li>
            ))}
          </ol>
        )}
      </section>

      {state.state !== 'approved' && !block.blocked ? (
        // Last on the page, below the text and the answers it approves (docs/ALPHIRE_UX.md: an exception to Alphire UX 4.1).
        <form id="approve-form" method="post" action="/api/approvals" className="my-5">
          <input type="hidden" name="proposal" value={String(proposal.id)} />
          <input type="hidden" name="action" value="approve" />
          <input type="hidden" name="fingerprint" value={fingerprint} />
          <button type="submit" className="btn btn-save">
            Approve This Exact Version
          </button>
        </form>
      ) : null}
      <p className="muted">Version fingerprint: {fingerprint.slice(0, 12)}</p>
    </main>
  );
}
