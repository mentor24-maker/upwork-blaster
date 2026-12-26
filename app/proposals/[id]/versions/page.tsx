import { notFound } from 'next/navigation';
import { appDatabase } from '../../../../lib/app_db.ts';
import type { DiffRow, DiffSide } from '../../../../lib/diff.ts';
import { getProposal } from '../../../../lib/draft.ts';
import type { VersionChange } from '../../../../lib/proposalVersions.ts';
import { compareVersions, defaultPair, versionHistory, type MarkedVersion } from '../../../../lib/versionHistory.ts';
import { DataTable } from '../../../data_table.tsx';
import { PageTop } from '../../../page_top.tsx';

// Read on every visit: a new edit adds a version. This page only reads.
export const dynamic = 'force-dynamic';

const when = (iso: string) =>
  new Date(iso).toLocaleString('en-US', { timeZone: 'America/Denver', dateStyle: 'medium', timeStyle: 'short' });
const CHANGE: Record<VersionChange, string> = {
  'first-draft': 'First draft',
  draft: 'Draft edited',
  answer: 'Answer changed',
  question: 'Question added',
};
const whose = (v: MarkedVersion) => (v.author === 'AI' ? 'the AI’s words' : 'your edit');

const SIGN: Record<DiffSide['kind'], string> = { same: ' ', removed: '−', added: '+' };

function Side({ side }: { side: DiffSide | null }) {
  if (!side) return <td className="blank" />;
  return (
    <td data-diff={side.kind}>
      <span aria-hidden="true" className="diff-sign">
        {SIGN[side.kind]}
      </span>
      {side.kind === 'removed' ? <span className="sr-only">Removed: </span> : side.kind === 'added' ? <span className="sr-only">Added: </span> : null}
      {side.text === '' ? ' ' : side.text}
    </td>
  );
}

function DiffTable({ rows, older, newer, empty = 'Empty in both versions.' }: { rows: DiffRow[]; older: number; newer: number; empty?: string }) {
  if (rows.length === 0) return <p className="muted">{empty}</p>;
  return (
    <table className="diff-table">
      <thead>
        <tr>
          <th>Version {older} (Older)</th>
          <th>Version {newer} (Newer)</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i}>
            <Side side={r.left} />
            <Side side={r.right} />
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Marks({ v }: { v: MarkedVersion }) {
  return (
    <>
      {v.approvals.map((a) => (
        <div key={`a${a.approvalId}`} data-mark="approved" data-stands={a.stands ? 'yes' : 'no'}>
          <strong className="ok-text">✓ Approved</strong> by you {when(a.approvedAt)} Mountain time
          {a.stands ? (
            ' (still stands)'
          ) : (
            <span className="error-text">
              {' '}
              (later cancelled {a.cancelledAt ? `${when(a.cancelledAt)} Mountain time` : ''}: {a.cancelledWhy})
            </span>
          )}
        </div>
      ))}
      {v.sent.map((s) => (
        <div key={`s${s.sentId}`} data-mark="sent">
          <strong>✉ Sent</strong>: you marked it sent {when(s.confirmedAt)} Mountain time.
        </div>
      ))}
    </>
  );
}

const pickNo = (v: string | string[] | undefined) => (typeof v === 'string' && /^\d{1,9}$/.test(v) ? Number(v) : v === undefined ? null : NaN);

export default async function VersionsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ a?: string | string[]; b?: string | string[] }>;
}) {
  const { id } = await params;
  const { a, b } = await searchParams;
  if (!/^\d{1,12}$/.test(id)) notFound();
  const db = appDatabase();
  const proposal = getProposal(db, Number(id));
  if (!proposal) notFound();
  const history = versionHistory(db, proposal.id);

  const fallback = defaultPair(history);
  const askedA = pickNo(a);
  const askedB = pickNo(b);
  // A number that is not one of this proposal's versions is not found, never another proposal's text.
  if (Number.isNaN(askedA) || Number.isNaN(askedB)) notFound();
  const pair: [number, number] | undefined =
    askedA !== null || askedB !== null ? [askedA ?? fallback?.[0] ?? 0, askedB ?? fallback?.[1] ?? 0] : fallback;
  const comparison = pair ? compareVersions(history, pair[0], pair[1]) : undefined;
  if (pair && !comparison) notFound();

  return (
    <main>
      <PageTop
        title="Version History"
        trail={[
          { label: 'Inbox', href: '/inbox' },
          { label: 'Proposal', href: `/proposals/${proposal.id}` },
        ]}
        note="Every saved version of this proposal, newest first."
      />
      <p>Nothing on this page changes a version, the draft, an approval or a send.</p>

      {history.versions.length === 0 ? (
        <p>No versions saved yet: one is kept as soon as the proposal has a draft.</p>
      ) : (
        <>
          <div id="versions">
            <DataTable
              caption="Saved versions of this proposal, newest first"
              columns={[
                { key: 'version', label: 'Version' },
                { key: 'change', label: 'What Changed' },
                { key: 'whose', label: 'Whose Words' },
                { key: 'saved', label: 'Saved (Mountain Time)' },
                { key: 'marks', label: 'Approved or Sent' },
              ]}
              rows={history.versions.map((v) => ({
                id: `v-${v.versionNo}`,
                text: '',
                sort: {},
                cells: {
                  version: <strong data-version={v.versionNo}>Version {v.versionNo}</strong>,
                  change: CHANGE[v.change],
                  whose: whose(v),
                  saved: when(v.savedAt),
                  marks: <Marks v={v} />,
                },
              }))}
            />
          </div>
          {history.unmatchedApprovals.length > 0 ? (
            <p className="muted">
              {history.unmatchedApprovals.length} approval{history.unmatchedApprovals.length === 1 ? '' : 's'} match no saved
              version (made before versions were kept).
            </p>
          ) : null}
          {history.unmatchedSent.length > 0 ? (
            <p data-mark="sent-unmatched">
              <strong>✉ Sent</strong>, but the version you sent is not in this list (approved before versions were kept):{' '}
              {history.unmatchedSent.map((s) => `you marked it sent ${when(s.confirmedAt)} Mountain time`).join('; ')}.
            </p>
          ) : null}

          <section id="compare" className="mt-6">
            <h2>Compare Two Versions</h2>
            <form method="get">
              <label className="field-beside">
                <span className="field-label">Older</span>
                <select name="a" defaultValue={String(comparison?.older.versionNo ?? '')}>
                  {history.versions.map((v) => (
                    <option key={v.versionNo} value={v.versionNo}>
                      Version {v.versionNo}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field-beside">
                <span className="field-label">Newer</span>
                <select name="b" defaultValue={String(comparison?.newer.versionNo ?? '')}>
                  {history.versions.map((v) => (
                    <option key={v.versionNo} value={v.versionNo}>
                      Version {v.versionNo}
                    </option>
                  ))}
                </select>
              </label>
              <button type="submit" className="btn">
                Compare
              </button>
            </form>

            {comparison ? (
              <>
                {comparison.older.versionNo === comparison.newer.versionNo ? (
                  <p className="muted">Only one version is picked, so there is nothing to compare it with.</p>
                ) : null}
                <h3>The Draft</h3>
                <DiffTable rows={comparison.draft} older={comparison.older.versionNo} newer={comparison.newer.versionNo} />
                {comparison.answers.length > 0 ? <h3>Screening Answers</h3> : null}
                {comparison.answers.map((ans, i) => (
                  <div key={i} className="list-item-gap">
                    <p className="flush-bottom">
                      <strong>{ans.question}</strong>
                      {ans.in === 'newer' ? (
                        <span className="muted"> (question added after version {comparison.older.versionNo})</span>
                      ) : ans.in === 'older' ? (
                        <span className="muted"> (question gone by version {comparison.newer.versionNo})</span>
                      ) : null}
                    </p>
                    <DiffTable
                      rows={ans.rows}
                      older={comparison.older.versionNo}
                      newer={comparison.newer.versionNo}
                      empty={
                        ans.in === 'newer'
                          ? `Not asked yet in version ${comparison.older.versionNo}, and not answered yet in version ${comparison.newer.versionNo}.`
                          : ans.in === 'older'
                            ? `It had no answer in version ${comparison.older.versionNo}.`
                            : undefined
                      }
                    />
                  </div>
                ))}
              </>
            ) : null}
          </section>
        </>
      )}
    </main>
  );
}
