// One title row per screen (Alphire UX 4.1 to 4.4): an optional trail of the
// pages above this one, the plain title as the only top-level heading, the screen's main
// button or link at the right, and at most one short line under it. Anything
// longer goes below as ordinary text.
import type { ReactNode } from 'react';

export type Crumb = { label: string; href: string };

export function PageTop({
  title,
  trail,
  note,
  actions,
}: {
  title: string;
  trail?: Crumb[];
  note?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <>
      {trail && trail.length > 0 ? (
        <nav className="trail" aria-label="Trail">
          <ol>
            {trail.map((c) => (
              <li key={c.href}>
                <a href={c.href}>{c.label}</a>
              </li>
            ))}
            <li aria-current="page">{title}</li>
          </ol>
        </nav>
      ) : null}
      <div className="title-row">
        <h1>{title}</h1>
        {actions ? <div className="title-actions">{actions}</div> : null}
      </div>
      {note ? <p className="title-desc">{note}</p> : null}
    </>
  );
}
