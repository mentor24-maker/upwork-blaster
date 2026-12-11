/**
 * What Phoebe reads (UB-31): four short lists of what is waiting on Dane, as
 * JSON, for GET /api/phoebe/summary (app/api/phoebe/summary/route.ts). The
 * shape is written up in docs/phoebe-read-key.md.
 *
 *   waitingForDecision   saved jobs with no Pursue or Pass in force (a
 *                        "Revisit later" counts as still waiting); not jobs a
 *                        hard exclusion set aside
 *   waitingForApproval   drafted proposals on jobs he is pursuing, not
 *                        approved as they stand now, and not marked sent
 *   sent                 every proposal he marked "I sent it"
 *   nextActions          every Pipeline job with a next action set
 *
 * Every item has a stable `id` ("job-12", "proposal-5"), a `title`, a `date`
 * (as the database keeps it, UTC ISO) and the `path` of its page in the app.
 *
 * It reads only. The route opens the REAL database file (app.sqlite) with a
 * read-only connection, so it shows Dane's real data even while the app is
 * in Demo mode, and the database itself refuses any write.
 *
 * Nothing here imports Next.js, so the tests run it directly.
 */

import { existsSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { approvalState } from './approval.ts';
import { databasePath } from './db.ts';
import { getProposal } from './draft.ts';
import { buildInbox, latestDecisions } from './inbox.ts';
import { buildPipeline, type PipelineStatus } from './pipeline.ts';

type Env = Record<string, string | undefined>;

export type SummaryItem = { id: string; title: string; date: string; path: string };

export type JobWaiting = SummaryItem & {
  /** null when he has not decided; "revisit" when he marked it to revisit later. */
  decision: null | 'revisit';
  /** 1 is the best-scored job; null when it is not scored. */
  rank: number | null;
  score: number | null;
};

export type ProposalWaiting = SummaryItem & {
  /** never approved; approved, then changed; or approved but held by a flag that opened since. */
  approval: 'none' | 'cancelled' | 'on-hold';
};

export type SentItem = SummaryItem & { status: PipelineStatus };

export type NextActionItem = SummaryItem & {
  nextAction: string;
  /** The app keeps no due date yet, so always null. */
  due: null;
  status: PipelineStatus;
};

export type PhoebeSummary = {
  app: 'Upwork Blaster';
  generatedAt: string;
  waitingForDecision: JobWaiting[];
  waitingForApproval: ProposalWaiting[];
  sent: SentItem[];
  nextActions: NextActionItem[];
};

const byDateDesc = <T extends SummaryItem>(a: T, b: T) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0);

/** The four lists from one database. Reads only, inside one read transaction. */
export function buildPhoebeSummary(db: DatabaseSync, now: Date = new Date()): PhoebeSummary {
  db.exec('BEGIN');
  try {
    const inbox = buildInbox(db);
    const waitingForDecision: JobWaiting[] = [...inbox.top, ...inbox.more, ...inbox.notScored]
      .filter((c) => c.decision === null || c.decision.decision === 'revisit')
      .map((c) => ({
        id: `job-${c.job.id}`,
        title: c.job.title,
        date: c.job.createdAt,
        path: `/inbox#job-${c.job.id}`,
        decision: c.decision ? 'revisit' : null,
        rank: c.rank,
        score: c.score,
      }));

    const board = buildPipeline(db);
    const cards = board.columns.flatMap((col) => col.cards);
    const sentIds = new Set(cards.map((c) => c.proposalId));

    const decisions = latestDecisions(db);
    const waitingForApproval: ProposalWaiting[] = [];
    const proposals = db
      .prepare('SELECT p.id, o.title FROM proposal p JOIN opportunity o ON o.id = p.opportunity_id ORDER BY p.id')
      .all() as { id: number; title: string }[];
    for (const row of proposals) {
      const id = Number(row.id);
      if (sentIds.has(id)) continue;
      const proposal = getProposal(db, id);
      if (!proposal || proposal.draft === null) continue;
      if (decisions.get(proposal.opportunityId)?.decision !== 'pursue') continue;
      const state = approvalState(db, id);
      if (state.state === 'approved') continue;
      waitingForApproval.push({
        id: `proposal-${id}`,
        title: String(row.title),
        date: proposal.editedAt ?? proposal.draftedAt ?? proposal.createdAt,
        path: `/proposals/${id}/review`,
        approval: state.state,
      });
    }

    const sent: SentItem[] = cards
      .map((c) => ({
        id: `proposal-${c.proposalId}`,
        title: c.title,
        date: c.sentAt,
        path: `/pipeline#job-${c.proposalId}`,
        status: c.status,
      }))
      .sort(byDateDesc);

    const nextAt = new Map(
      (db.prepare('SELECT proposal_id, updated_at FROM pipeline_next_action').all() as { proposal_id: number; updated_at: string }[]).map(
        (r) => [Number(r.proposal_id), String(r.updated_at)],
      ),
    );
    const nextActions: NextActionItem[] = cards
      .filter((c) => c.nextAction !== null)
      .map((c) => ({
        id: `proposal-${c.proposalId}`,
        title: c.title,
        date: nextAt.get(c.proposalId) ?? c.statusSince,
        path: `/pipeline#job-${c.proposalId}`,
        nextAction: c.nextAction as string,
        due: null,
        status: c.status,
      }))
      .sort(byDateDesc);

    return {
      app: 'Upwork Blaster',
      generatedAt: now.toISOString(),
      waitingForDecision,
      waitingForApproval: waitingForApproval.sort(byDateDesc),
      sent,
      nextActions,
    };
  } finally {
    db.exec('COMMIT');
  }
}

/**
 * Open the real database (never the Demo one) read-only, or null when it
 * does not exist yet. Opened per request and closed by the caller.
 */
export function openRealDatabaseReadOnly(env: Env = process.env): DatabaseSync | null {
  const path = databasePath(env);
  if (!existsSync(path)) return null;
  const db = new DatabaseSync(path, { readOnly: true });
  db.exec('PRAGMA busy_timeout = 5000;');
  return db;
}
