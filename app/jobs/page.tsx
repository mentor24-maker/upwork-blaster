import { appDatabase } from '../../lib/app_db.ts';
import { listJobs, type SavedJob } from '../../lib/jobs.ts';
import { budgetAmounts, latestEvaluations } from '../../lib/score.ts';
import { jobsStrip } from '../../lib/messages.ts';
import { MessageStrip } from '../message_strip.tsx';
import { ExternalLink, RefreshCw } from 'lucide-react';
import { DataTable } from '../data_table.tsx';
import { jobSearchText } from '../../lib/table_rows.ts';
import { PageTop } from '../page_top.tsx';

const UNKNOWN = <em className="muted">unknown</em>;
const show = (v: string | number | null) => (v === null ? UNKNOWN : String(v));
const jobType = (t: SavedJob['jobType']) => (t === 'fixed' ? 'Fixed price' : t === 'hourly' ? 'Hourly' : UNKNOWN);
const savedAt = (iso: string) =>
  new Date(iso).toLocaleString('en-US', { timeZone: 'America/Denver', dateStyle: 'medium', timeStyle: 'short' });

export default async function JobsPage({ searchParams }: { searchParams: Promise<{ saved?: string | string[]; demo?: string | string[]; error?: string | string[]; scored?: string | string[]; was?: string | string[]; now?: string | string[] }> }) {
  const { saved, demo, error, scored, was, now } = await searchParams;
  const db = appDatabase();
  const jobs = listJobs(db);
  // Jobs that still have a score in force, so a failed re-score can say the earlier score counts.
  const scoreInForce = new Set(latestEvaluations(db).map((e) => e.opportunityId));
  const savedJob = typeof saved === 'string' ? jobs.find((j) => String(j.id) === saved) : undefined;
  const scoredJob = typeof scored === 'string' ? jobs.find((j) => String(j.id) === scored) : undefined;
  const message = jobsStrip({ saved, demo, error, scored, was, now }, savedJob?.title, scoredJob?.title);
  return (
    <main>
      <MessageStrip message={message} />
      <PageTop title="Saved Jobs" actions={<a href="/jobs/new" className="btn btn-primary">
            Add a Job
          </a>} />
      {jobs.length === 0 ? (
        <p>No jobs saved yet: this list holds every job you save, and it is empty until you add one. Press Add a Job to start.</p>
      ) : (
        <DataTable
          caption="Saved jobs"
          searchLabel="Search Jobs"
          columns={[
            { key: 'title', label: 'Title', sortable: true },
            { key: 'budget', label: 'Budget', sortable: true },
            { key: 'type', label: 'Type', sortable: true },
            { key: 'posted', label: 'Posted' },
            { key: 'connects', label: 'Connects', sortable: true },
            { key: 'client', label: 'Client', sortable: true },
            { key: 'saved', label: 'Saved (Mountain Time)', sortable: true },
          ]}
          rows={jobs.map((j) => ({
            id: `job-${j.id}`,
            text: jobSearchText(j),
            sort: {
              title: j.title,
              budget: j.budget ? (budgetAmounts(j.budget)[0] ?? null) : null,
              type: j.jobType,
              connects: j.connectsCost,
              client: j.client,
              saved: j.createdAt,
            },
            cells: {
              title: (
                <>
                  <a href={j.url} target="_blank" rel="noreferrer noopener">
                    <strong>{j.title}</strong>
                  </a>
                  {j.extractionProblem ? (
                    <div className="error-text">
                      The AI could not read this post ({j.extractionProblem}). Blank fields stay unknown.
                    </div>
                  ) : null}
                  {j.scoringProblem ? (
                    <div className="error-text">
                      {scoreInForce.has(j.id)
                        ? `Scoring it again failed (${j.scoringProblem}). Its earlier score still counts.`
                        : `This job is not scored: scoring it failed (${j.scoringProblem}).`}
                    </div>
                  ) : null}
                </>
              ),
              budget: show(j.budget),
              type: jobType(j.jobType),
              posted: show(j.postedAt),
              connects: show(j.connectsCost),
              client: show(j.client),
              saved: savedAt(j.createdAt),
            },
            actions: (
              <>
                <a
                  href={j.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="icon-btn"
                  aria-label={`Open the Upwork post for ${j.title}`}
                >
                  <ExternalLink size={16} strokeWidth={1} aria-hidden="true" />
                </a>
                <form method="post" action="/api/score-again">
                  <input type="hidden" name="id" value={j.id} />
                  <button type="submit" className="icon-btn" title="Score Again" aria-label={`Score Again: ${j.title}`}>
                    <RefreshCw size={16} strokeWidth={1} aria-hidden="true" />
                  </button>
                </form>
              </>
            ),
            detail:
              j.extractedAt && !j.extractionProblem
                ? {
                    summary: 'How the fields were read',
                    content: <p className="muted">Fields read from the post by the AI; “unknown” means the post did not say.</p>,
                  }
                : undefined,
          }))}
        />
      )}
    </main>
  );
}
