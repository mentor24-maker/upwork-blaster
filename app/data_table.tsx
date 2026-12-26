'use client';
// The one table every list draws (Alphire UX 8.1 to 8.7): a heading row, a wrap
// that scrolls inside itself, search and a sort button in each useful heading.
// The server writes each row's cells; this file only filters and orders them.
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronDown, ChevronUp, Search, X } from 'lucide-react';
import { Fragment, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import {
  matchRows,
  rowIdFromHash,
  searchHidesLinkedRow,
  sortRows,
  type SortDirection,
  type TableRow,
} from '../lib/table_rows.ts';

export type Column = {
  key: string;
  /** The heading, in Title Case. */
  label: string;
  /** True gives the heading a sort button. */
  sortable?: boolean;
};

export type DataRow = TableRow & {
  cells: Record<string, ReactNode>;
  /** Icons for this row's own actions, drawn in the last column. */
  actions?: ReactNode;
  /** Long text that opens under the row. */
  detail?: { summary: string; content: ReactNode; open?: boolean };
};

const ICON = { size: 16, strokeWidth: 1, 'aria-hidden': true } as const;

export function DataTable({
  columns,
  rows,
  caption,
  searchLabel,
  searchNote,
  nothingFound = 'No row matches this search.',
}: {
  columns: Column[];
  rows: DataRow[];
  /** Says what the table holds, for a screen reader. */
  caption: string;
  /** Present: the table has a search box with this label. */
  searchLabel?: string;
  /** One plain line under the search, e.g. what it covers. */
  searchNote?: string;
  nothingFound?: string;
}) {
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<string | null>(null);
  const [direction, setDirection] = useState<SortDirection>('ascending');
  const [opened, setOpened] = useState<Set<string>>(() => new Set(rows.filter((r) => r.detail?.open).map((r) => r.id)));
  const searchId = useId();
  // The address handler below outlives each keystroke, so it reads the search through a ref.
  const queryNow = useRef(query);
  queryNow.current = query;
  const hasActions = rows.some((r) => r.actions || r.detail);
  // Rows a search does not match stay on the page, hidden, so an open edit form keeps what was typed in it.
  const matching = new Set(matchRows(rows, query).map((r) => r.id));
  const ordered = sortRows(rows, sortBy, direction);
  const shownCount = matching.size;

  // A link to one row (`/jobs#job-12`) must land on it: clear a search that hides it, then scroll to it.
  useEffect(() => {
    const land = () => {
      const id = rowIdFromHash(window.location.hash);
      if (id === null) return;
      if (searchHidesLinkedRow(rows, queryNow.current, window.location.hash)) setQuery('');
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView());
    };
    land();
    window.addEventListener('hashchange', land);
    return () => window.removeEventListener('hashchange', land);
    // Only a new address or new rows matter, not each keystroke.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows]);

  const press = (key: string) => {
    if (sortBy === key && direction === 'ascending') setDirection('descending');
    else if (sortBy === key) setSortBy(null);
    else {
      setSortBy(key);
      setDirection('ascending');
    }
  };
  const toggle = (id: string, open: boolean) =>
    setOpened((prev) => {
      const next = new Set(prev);
      if (open) next.add(id);
      else next.delete(id);
      return next;
    });

  return (
    <div className="table-block">
      {searchLabel ? (
        <div className="table-search">
          <label className="field-beside" htmlFor={searchId}>
            <span className="field-label">{searchLabel}</span>
          </label>
          <input
            id={searchId}
            type="search"
            className="w-short"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setQuery('');
            }}
          />
          <span className="table-search-icon" aria-hidden="true">
            <Search {...ICON} />
          </span>
          {query ? (
            <button type="button" className="icon-btn" aria-label="Clear the Search" onClick={() => setQuery('')}>
              <X {...ICON} />
            </button>
          ) : null}
          <span className="muted" aria-live="polite">
            {shownCount} of {rows.length} shown
          </span>
        </div>
      ) : null}
      {searchNote ? <p className="muted">{searchNote}</p> : null}
      <div className="table-wrap">
        <table className="data-table">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr>
              {columns.map((c) => (
                <th
                  key={c.key}
                  scope="col"
                  aria-sort={c.sortable ? (sortBy === c.key ? direction : 'none') : undefined}
                >
                  {c.sortable ? (
                    <button type="button" className="sort-btn" onClick={() => press(c.key)}>
                      {c.label}
                      {sortBy === c.key ? (
                        direction === 'ascending' ? <ArrowUp {...ICON} /> : <ArrowDown {...ICON} />
                      ) : (
                        <ArrowUpDown {...ICON} />
                      )}
                    </button>
                  ) : (
                    c.label
                  )}
                </th>
              ))}
              {hasActions ? <th scope="col">Actions</th> : null}
            </tr>
          </thead>
          <tbody>
            {ordered.map((r) => {
              const open = opened.has(r.id);
              const hidden = !matching.has(r.id);
              return (
                <Fragment key={r.id}>
                  <tr id={r.id} hidden={hidden}>
                    {columns.map((c) => (
                      <td key={c.key} className={`col-${c.key}`}>
                        {r.cells[c.key]}
                      </td>
                    ))}
                    {hasActions ? (
                      <td>
                        <div className="row-actions">
                          {r.detail ? (
                            <button
                              type="button"
                              className="icon-btn"
                              aria-label={`${open ? 'Hide' : 'Show'} ${r.detail.summary}`}
                              aria-expanded={open}
                              aria-controls={`${r.id}-more`}
                              onClick={() => toggle(r.id, !open)}
                            >
                              {open ? <ChevronUp {...ICON} /> : <ChevronDown {...ICON} />}
                            </button>
                          ) : null}
                          {r.actions}
                        </div>
                      </td>
                    ) : null}
                  </tr>
                  {r.detail ? (
                    <tr className="row-more" id={`${r.id}-more`} hidden={hidden}>
                      <td colSpan={columns.length + (hasActions ? 1 : 0)}>
                        <details open={open} onToggle={(e) => toggle(r.id, e.currentTarget.open)}>
                          <summary>{r.detail.summary}</summary>
                          {r.detail.content}
                        </details>
                      </td>
                    </tr>
                  ) : null}
                </Fragment>
              );
            })}
            {shownCount === 0 ? (
              <tr>
                <td colSpan={columns.length + (hasActions ? 1 : 0)} className="muted">
                  {nothingFound}
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
