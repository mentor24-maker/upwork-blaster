import { appDatabase } from '../../lib/app_db.ts';
import {
  listEntries,
  MAX_LINKS,
  portfolioFormMessage,
  STATUS_LABELS,
  STATUSES,
  type SavedEntry,
} from '../../lib/portfolio.ts';
import { PageTop } from '../page_top.tsx';

const savedAt = (iso: string) =>
  new Date(iso).toLocaleString('en-US', { timeZone: 'America/Denver', dateStyle: 'medium', timeStyle: 'short' });

/** The fields shared by the add form and each entry's edit form. */
function EntryFields({ entry }: { entry?: SavedEntry }) {
  return (
    <>
      <label className="field">
        <span className="field-label">Project</span>
        <input className="w-short" name="project" required maxLength={200} defaultValue={entry?.project ?? ''} />
      </label>
      <label className="field-beside">
        <span className="field-label">Status</span>
        <select name="status" defaultValue={entry?.status ?? 'delivered'}>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span className="field-label">Features</span>
        <span className="field-hint">What it does or shows, in your words. A proposal may quote this.</span>
        <textarea className="w-long" name="features" rows={4} defaultValue={entry?.features ?? ''} />
      </label>
      <label className="field">
        <span className="field-label">Links</span>
        <span className="field-hint">One web address per line (up to {MAX_LINKS}).</span>
        <textarea className="w-long" name="links" rows={3} defaultValue={entry?.links.join('\n') ?? ''} />
      </label>
      <div className="field">
        <label className="check">
          <input type="checkbox" name="approvedForUse" value="1" defaultChecked={entry?.approvedForUse ?? false} />
          <span className="field-label">Approved for Use</span>
        </label>
        <span className="field-hint">Only approved entries can ever be cited in a proposal.</span>
      </div>
    </>
  );
}

export default async function PortfolioPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string | string[]; removed?: string | string[]; error?: string | string[]; id?: string | string[] }>;
}) {
  const { saved, removed, error, id } = await searchParams;
  const entries = listEntries(appDatabase());
  const justSaved = typeof saved === 'string' ? entries.find((e) => String(e.id) === saved) : undefined;
  const message = portfolioFormMessage(error);
  const failedEdit = typeof id === 'string' ? id : undefined;
  const approved = entries.filter((e) => e.approvedForUse).length;

  return (
    <main>
      <PageTop
        title="Portfolio"
        note="The projects and facts a proposal is allowed to cite."
        actions={
          <a href="#add-entry" className="btn btn-primary">
            Add an Entry
          </a>
        }
      />
      <p>
        {entries.length} entr{entries.length === 1 ? 'y' : 'ies'}, {approved} approved for use.
      </p>
      {justSaved ? <p role="status">Saved “{justSaved.project}”.</p> : null}
      {removed === '1' ? <p role="status">Entry removed.</p> : null}
      {message ? (
        <p role="alert" className="error-text">
          {message}
        </p>
      ) : null}

      {entries.length === 0 ? (
        <p>No entries yet.</p>
      ) : (
        <ul className="plain-list">
          {entries.map((e) => (
            <li key={e.id} id={`entry-${e.id}`} className="row-item">
              <strong>{e.project}</strong>
              <span className={e.status === 'delivered' ? 'tag ok' : 'tag warn'}>{STATUS_LABELS[e.status]}</span>
              <span className={e.approvedForUse ? 'tag ok' : 'tag warn'}>{e.approvedForUse ? 'Approved for use' : 'Not approved'}</span>
              {e.features ? <p className="prose">{e.features}</p> : null}
              {e.links.length > 0 ? (
                <ul>
                  {e.links.map((l) => (
                    <li key={l}>
                      <a href={l} target="_blank" rel="noreferrer noopener">
                        {l}
                      </a>
                    </li>
                  ))}
                </ul>
              ) : null}
              <div className="muted">Last saved {savedAt(e.updatedAt)} Mountain time</div>
              <details open={failedEdit === String(e.id)} className="mt-3">
                <summary>Edit</summary>
                <form method="post" action="/api/portfolio" className="mt-3">
                  <input type="hidden" name="action" value="update" />
                  <input type="hidden" name="id" value={e.id} />
                  <EntryFields entry={e} />
                  <button type="submit" className="btn btn-save">
                    Save Changes
                  </button>
                </form>
              </details>
              <form method="post" action="/api/portfolio" className="mt-3">
                <input type="hidden" name="action" value="remove" />
                <input type="hidden" name="id" value={e.id} />
                <label className="check">
                  <input type="checkbox" name="confirm" required /> Yes, Remove This Entry for Good
                </label>
                <div className="btn-row">
                  <button type="submit" className="btn btn-danger">
                    Remove
                  </button>
                </div>
              </form>
            </li>
          ))}
        </ul>
      )}

      <h2 id="add-entry">Add an Entry</h2>
      <form method="post" action="/api/portfolio">
        <input type="hidden" name="action" value="add" />
        <EntryFields />
        <button type="submit" className="btn btn-save">
          Add to Portfolio
        </button>
      </form>
    </main>
  );
}
