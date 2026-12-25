import { appDatabase } from '../../lib/app_db.ts';
import { activityCount, activityLines, DEFAULT_LIMIT } from '../../lib/activity.ts';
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
        <ol className="plain-list">
          {lines.map((l) => (
            <li key={l.id} data-activity={l.id} className="row-item slim">
              <div className="muted">
                {l.when} · {l.who}
              </div>
              <div className="wrap-anywhere">
                {l.what} {l.link ? <a href={l.link}>Open</a> : null}
              </div>
            </li>
          ))}
        </ol>
      )}
      {total > lines.length ? (
        <p className="muted">
          Showing the newest {DEFAULT_LIMIT} of {total}.
        </p>
      ) : null}
    </main>
  );
}
