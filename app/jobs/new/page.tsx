import { jobFormMessage } from '../../../lib/jobs.ts';
import { PageTop } from '../../page_top.tsx';

export default async function NewJobPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[]; existing?: string | string[] }>;
}) {
  const { error, existing } = await searchParams;
  const message = jobFormMessage(error);
  const existingId = typeof existing === 'string' && /^\d+$/.test(existing) ? existing : null;
  return (
    <main>
      <PageTop
        title="New Job"
        trail={[{ label: 'Saved Jobs', href: '/jobs' }]}
        note="Paste a job post you found on Upwork."
        actions={
          <button type="submit" form="new-job-form">
            Save Job
          </button>
        }
      />
      <p>
        Leave any other field blank: when you save, the AI reads it out of the
        post’s text, and a field the post does not state is kept as unknown. What you type yourself is never replaced.
      </p>
      {message ? (
        <p role="alert" className="error-text">
          {message}
          {error === 'duplicate' && existingId ? (
            <>
              {' '}
              <a href={`/jobs#job-${existingId}`}>See the saved job.</a>
            </>
          ) : null}
        </p>
      ) : null}
      <form id="new-job-form" method="post" action="/api/jobs">
        <label className="field">
          Link to the Job on Upwork (Required)
          <input className="input" type="url" name="url" required placeholder="https://www.upwork.com/jobs/~..." />
        </label>
        <label className="field">
          Title (Required)
          <input className="input" type="text" name="title" required maxLength={2000} />
        </label>
        <label className="field">
          The Post’s Text (Required)
          <textarea className="input" name="description" required rows={14} maxLength={50000} />
        </label>
        <label className="field">
          Budget or Rate
          <input className="input" type="text" name="budget" maxLength={2000} placeholder="e.g. $1,500 or $40–60/hr" />
        </label>
        <label className="field">
          Job Type
          <select className="input" name="job_type" defaultValue="">
            <option value="">Not stated</option>
            <option value="fixed">Fixed price</option>
            <option value="hourly">Hourly</option>
          </select>
        </label>
        <label className="field">
          Posted
          <input className="input" type="text" name="posted_at" maxLength={2000} placeholder="e.g. 2 hours ago" />
        </label>
        <label className="field">
          About the Client
          <textarea
            className="input"
            name="client"
            rows={3}
            maxLength={2000}
            placeholder="What the post shows: payment verified, rating, total spent, location…"
          />
        </label>
        <label className="field">
          Connects to Apply
          <input className="input" type="number" name="connects_cost" min={0} max={9999} step={1} />
        </label>
      </form>
    </main>
  );
}
