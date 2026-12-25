import { appDatabase } from '../lib/app_db.ts';
import { aiSpendSummary, spendLine } from '../lib/ai/usage.ts';
import { PageTop } from './page_top.tsx';

// Read on every visit, never baked in when the app is built: the AI spend
// total changes with each saved job.
export const dynamic = 'force-dynamic';

export default function HomePage() {
  const spend = aiSpendSummary(appDatabase());
  return (
    <main>
      <PageTop title="Home" />
      <ul className="tiles">
        <li>
          <a className="tile" href="/inbox">
            <span className="tile-name">Inbox</span>
            <span className="tile-note">Your jobs ranked, top five first</span>
          </a>
        </li>
        <li>
          <a className="tile" href="/jobs">
            <span className="tile-name">Saved Jobs</span>
            <span className="tile-note">Every job you have pasted in</span>
          </a>
        </li>
        <li>
          <a className="tile" href="/jobs/new">
            <span className="tile-name">Add a Job</span>
            <span className="tile-note">Paste a post you found on Upwork</span>
          </a>
        </li>
        <li>
          <a className="tile" href="/pipeline">
            <span className="tile-name">Pipeline</span>
            <span className="tile-note">Sent jobs, through replied, interviewing, won or lost</span>
          </a>
        </li>
        <li>
          <a className="tile" href="/preferences">
            <span className="tile-name">Preferences</span>
            <span className="tile-note">What you want, and how jobs are ranked</span>
          </a>
        </li>
        <li>
          <a className="tile" href="/portfolio">
            <span className="tile-name">Portfolio</span>
            <span className="tile-note">The work a proposal may cite</span>
          </a>
        </li>
        <li>
          <a className="tile" href="/activity">
            <span className="tile-name">Activity</span>
            <span className="tile-note">What you and the AI did, newest first</span>
          </a>
        </li>
        <li>
          <a className="tile" href="/api/export">
            <span className="tile-name">Export My Data</span>
            <span className="tile-note">Everything you have saved here, as one JSON file</span>
          </a>
        </li>
      </ul>
      <p id="ai-spend">{spendLine(spend)}</p>
    </main>
  );
}
