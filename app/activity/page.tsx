import { appDatabase } from '../../lib/app_db.ts';
import { activityCount, activityLines, DEFAULT_LIMIT } from '../../lib/activity.ts';
import { ArrowUpRight } from 'lucide-react';
import { DataTable } from '../data_table.tsx';
import { PageTop } from '../page_top.tsx';

// The activity log: what you and the AI did, newest first, in Mountain time
// (lib/activity.ts writes each line from the save it describes). Read on
// every visit: it grows with each click.
export const dynamic = 'force-dynamic';

export default function ActivityPage() {
  const db = appDatabase();
  const lines = activityLines(db);
  const total = activityCount(db);
  return (
    <main>
      <PageTop title="Activity" note="What you and the AI did in Upwork Blaster, newest first." />
      <p>Times are Mountain time.</p>
      {lines.length === 0 ? (
        <p>Nothing has happened yet.</p>
      ) : (
        <DataTable
          caption="Activity log, newest first"
          searchLabel="Search Activity"
          searchNote={
            total > lines.length
              ? `Search covers the newest ${lines.length} of ${total} lines shown here, not the older ones.`
              : 'Search covers every line in the log.'
          }
          columns={[
            { key: 'when', label: 'When (Mountain Time)', sortable: true },
            { key: 'who', label: 'Who', sortable: true },
            { key: 'what', label: 'What Happened' },
          ]}
          rows={lines.map((l) => ({
            id: `activity-${l.id}`,
            text: `${l.when} ${l.who} ${l.what}`,
            sort: { when: l.id, who: l.who },
            cells: {
              when: l.when,
              who: l.who,
              what: <span data-activity={l.id}>{l.what}</span>,
            },
            actions: l.link ? (
              <a href={l.link} className="icon-btn" aria-label={`Open what this line is about: ${l.what}`}>
                <ArrowUpRight size={16} strokeWidth={1} aria-hidden="true" />
              </a>
            ) : undefined,
          }))}
        />
      )}
      {total > lines.length ? (
        <p className="muted">
          Showing the newest {DEFAULT_LIMIT} of {total}.
        </p>
      ) : null}
    </main>
  );
}
