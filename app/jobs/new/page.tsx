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
          <button type="submit" form="new-job-form" className="btn btn-save">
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
          <span className="field-label">Link to the Job on Upwork (Required)</span>
          <input className="w-long" type="url" name="url" required placeholder="https://www.upwork.com/jobs/~..." />
        </label>
        <label className="field">
          <span className="field-label">Title (Required)</span>
          <input className="w-long" type="text" name="title" required maxLength={2000} />
        </label>
        <label className="field">
          <span className="field-label">The Post’s Text (Required)</span>
          <textarea className="w-long" name="description" required rows={14} maxLength={50000} />
        </label>
        <label className="field">
          <span className="field-label">Budget or Rate</span>
          <input className="w-short" type="text" name="budget" maxLength={2000} placeholder="e.g. $1,500 or $40–60/hr" />
        </label>
        <label className="field-beside">
          <span className="field-label">Job Type</span>
          <select name="job_type" defaultValue="">
            <option value="">Not stated</option>
            <option value="fixed">Fixed price</option>
            <option value="hourly">Hourly</option>
          </select>
        </label>
        <label className="field">
          <span className="field-label">Posted</span>
          <input className="w-short" type="text" name="posted_at" maxLength={2000} placeholder="e.g. 2 hours ago" />
        </label>
        <label className="field">
          <span className="field-label">About the Client</span>
          <textarea
            className="w-long"
            name="client"
            rows={3}
            maxLength={2000}
            placeholder="What the post shows: payment verified, rating, total spent, location…"
          />
        </label>
        <label className="field-beside">
          <span className="field-label">Connects to Apply</span>
          <input className="w-number" type="number" name="connects_cost" min={0} max={9999} step={1} />
        </label>
      </form>
    </main>
  );
}
