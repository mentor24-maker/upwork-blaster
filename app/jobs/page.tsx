import { appDatabase } from '../../lib/app_db.ts';
import { listJobs, type SavedJob } from '../../lib/jobs.ts';
import { jobsStrip } from '../../lib/messages.ts';
import { MessageStrip } from '../message_strip.tsx';
import { PageTop } from '../page_top.tsx';

const UNKNOWN = <em className="muted">unknown</em>;
const show = (v: string | number | null) => (v === null ? UNKNOWN : String(v));
const jobType = (t: SavedJob['jobType']) => (t === 'fixed' ? 'Fixed price' : t === 'hourly' ? 'Hourly' : UNKNOWN);
const savedAt = (iso: string) =>
  new Date(iso).toLocaleString('en-US', { timeZone: 'America/Denver', dateStyle: 'medium', timeStyle: 'short' });

export default async function JobsPage({ searchParams }: { searchParams: Promise<{ saved?: string | string[]; demo?: string | string[]; error?: string | string[] }> }) {
  const { saved, demo, error } = await searchParams;
  const jobs = listJobs(appDatabase());
  const savedJob = typeof saved === 'string' ? jobs.find((j) => String(j.id) === saved) : undefined;
  const message = jobsStrip({ saved, demo, error }, savedJob?.title);
  return (
    <main>
      <MessageStrip message={message} />
      <PageTop title="Saved Jobs" actions={<a href="/jobs/new" className="btn btn-primary">
            Add a Job
          </a>} />
      {jobs.length === 0 ? (
        <p>No jobs saved yet: this list holds every job you save, and it is empty until you add one. Press Add a Job to start.</p>
      ) : (
        <ul className="plain-list">
          {jobs.map((j) => (
            <li key={j.id} id={`job-${j.id}`} className="row-item">
              <strong>
                <a href={j.url} target="_blank" rel="noreferrer noopener">
                  {j.title}
                </a>
              </strong>
              <div>
                Budget: {show(j.budget)} · Type: {jobType(j.jobType)} · Posted: {show(j.postedAt)} · Connects:{' '}
                {show(j.connectsCost)}
              </div>
              <div>Client: {show(j.client)}</div>
              {j.extractionProblem ? (
                <div className="error-text">
                  The AI could not read this post ({j.extractionProblem}). Blank fields stay unknown.
                </div>
              ) : j.extractedAt ? (
                <div className="muted">Fields read from the post by the AI; “unknown” means the post did not say.</div>
              ) : null}
              {j.scoringProblem ? (
                <div className="error-text">This job is not scored: scoring it failed ({j.scoringProblem}).</div>
              ) : null}
              <div className="muted">Saved {savedAt(j.createdAt)} Mountain time</div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
