import { appDatabase } from '../../lib/app_db.ts';
import {
  listEntries,
  MAX_LINKS,
  STATUS_LABELS,
  STATUSES,
  type SavedEntry,
} from '../../lib/portfolio.ts';
import { portfolioStrip } from '../../lib/messages.ts';
import { ConfirmRemove } from '../confirm_dialog.tsx';
import { DataTable } from '../data_table.tsx';
import { MessageStrip } from '../message_strip.tsx';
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
  searchParams: Promise<{ saved?: string | string[]; removed?: string | string[]; error?: string | string[]; id?: string | string[]; project?: string | string[] }>;
}) {
  const { saved, removed, error, id, project } = await searchParams;
  const entries = listEntries(appDatabase());
  const justSaved = typeof saved === 'string' ? entries.find((e) => String(e.id) === saved) : undefined;
  const message = portfolioStrip({ error, removed, project }, justSaved?.project);
  const failedEdit = typeof id === 'string' ? id : undefined;
  const approved = entries.filter((e) => e.approvedForUse).length;

  return (
    <main>
      <MessageStrip message={message} />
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

      {entries.length === 0 ? (
        <p id="portfolio-entries">No entries yet: a proposal can cite only what is saved here, so this stays empty until you add your first entry below.</p>
      ) : (
        <div id="portfolio-entries">
          <DataTable
            caption="Portfolio entries"
            searchLabel="Search Entries"
            columns={[
              { key: 'project', label: 'Project', sortable: true },
              { key: 'status', label: 'Status', sortable: true },
              { key: 'approved', label: 'Approved', sortable: true },
              { key: 'features', label: 'Features' },
              { key: 'links', label: 'Links' },
              { key: 'saved', label: 'Last Saved (Mountain Time)', sortable: true },
            ]}
            rows={entries.map((e) => ({
              id: `entry-${e.id}`,
              text: [e.project, STATUS_LABELS[e.status], e.approvedForUse ? 'Approved for use' : 'Not approved', e.features, ...e.links].join(' '),
              sort: {
                project: e.project,
                status: STATUS_LABELS[e.status],
                approved: e.approvedForUse ? 1 : 0,
                saved: e.updatedAt,
              },
              cells: {
                project: <strong>{e.project}</strong>,
                status: <span className={e.status === 'delivered' ? 'tag ok' : 'tag warn'}>{STATUS_LABELS[e.status]}</span>,
                approved: <span className={e.approvedForUse ? 'tag ok' : 'tag warn'}>{e.approvedForUse ? 'Approved for use' : 'Not approved'}</span>,
                features: e.features ? <p className="prose">{e.features}</p> : null,
                links:
                  e.links.length > 0 ? (
                    <ul className="plain-list">
                      {e.links.map((l) => (
                        <li key={l}>
                          <a href={l} target="_blank" rel="noreferrer noopener">
                            {l}
                          </a>
                        </li>
                      ))}
                    </ul>
                  ) : null,
                saved: savedAt(e.updatedAt),
              },
              actions: (
                <ConfirmRemove
                  icon
                  action="/api/portfolio"
                  fields={{ action: 'remove', id: String(e.id) }}
                  name={e.project}
                  what="It is taken out of the portfolio for good, and no proposal can cite it any more. This cannot be undone."
                />
              ),
              detail: {
                summary: 'Edit',
                open: failedEdit === String(e.id),
                content: (
                  <form method="post" action="/api/portfolio" className="mt-3">
                    <input type="hidden" name="action" value="update" />
                    <input type="hidden" name="id" value={e.id} />
                    <EntryFields entry={e} />
                    <button type="submit" className="btn btn-save">
                      Save Changes
                    </button>
                  </form>
                ),
              },
            }))}
          />
        </div>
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
