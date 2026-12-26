/**
 * The plain rules behind the shared table (app/data_table.tsx, Alphire UX 8.6
 * and 8.7): which rows a search keeps, in what order a sort puts them, and when
 * a link to one row must clear the search so the row can be found.
 * Nothing here touches the page, so tests run it directly.
 */

export type SortValue = string | number | null;
export type SortDirection = 'ascending' | 'descending';

export type TableRow = {
  /** The row's place on the page: `job-12` makes `/jobs#job-12` land on it. */
  id: string;
  /** Everything a search looks through, as plain text. */
  text: string;
  /** What each sortable column sorts by; null means unknown and sorts last. */
  sort: Record<string, SortValue>;
};

/** The words of a search, lower case. Every word must appear in the row. */
const words = (query: string) => query.toLowerCase().split(/\s+/).filter(Boolean);

/** The rows a search keeps, in their own order. An empty search keeps all. */
export function matchRows<T extends TableRow>(rows: readonly T[], query: string): T[] {
  const wanted = words(query);
  if (wanted.length === 0) return [...rows];
  return rows.filter((r) => {
    const text = r.text.toLowerCase();
    return wanted.every((w) => text.includes(w));
  });
}

/** The rows ordered by one column. Unknown values come last either way; ties keep their own order. */
export function sortRows<T extends TableRow>(rows: readonly T[], column: string | null, direction: SortDirection): T[] {
  if (!column) return [...rows];
  const sign = direction === 'ascending' ? 1 : -1;
  return rows
    .map((row, index) => ({ row, index }))
    .sort((x, y) => {
      const a = x.row.sort[column] ?? null;
      const b = y.row.sort[column] ?? null;
      if (a === null && b === null) return x.index - y.index;
      if (a === null) return 1;
      if (b === null) return -1;
      const order =
        typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b), 'en', { numeric: true });
      return order === 0 ? x.index - y.index : order * sign;
    })
    .map((x) => x.row);
}

/** The row id a web address's `#…` names, or null. */
export function rowIdFromHash(hash: string): string | null {
  const id = hash.replace(/^#/, '');
  if (!id) return null;
  try {
    return decodeURIComponent(id);
  } catch {
    return null;
  }
}

/**
 * True when the address points at a row this search hides, so the search must
 * be cleared for the link to land (a link never ends on nothing).
 */
export function searchHidesLinkedRow(rows: readonly TableRow[], query: string, hash: string): boolean {
  const id = rowIdFromHash(hash);
  if (id === null || !rows.some((r) => r.id === id)) return false;
  return !matchRows(rows, query).some((r) => r.id === id);
}

/**
 * What a search looks through for one saved job: every field the table draws,
 * with the word "unknown" standing in for each empty one, exactly as the row
 * shows it, so searching "unknown" finds the rows that say so.
 */
export function jobSearchText(j: {
  title: string;
  budget: string | null;
  jobType: 'fixed' | 'hourly' | null;
  postedAt: string | null;
  connectsCost: number | string | null;
  client: string | null;
  extractionProblem?: string | null;
  scoringProblem?: string | null;
}): string {
  const typeText = j.jobType === 'fixed' ? 'Fixed price' : j.jobType === 'hourly' ? 'Hourly' : null;
  const shown = (v: string | number | null | undefined) => (v === null || v === undefined || v === '' ? 'unknown' : String(v));
  return [
    j.title,
    shown(j.budget),
    shown(typeText),
    shown(j.postedAt),
    shown(j.connectsCost),
    shown(j.client),
    j.extractionProblem,
    j.scoringProblem,
  ]
    .filter((v) => v !== null && v !== undefined && v !== '')
    .join(' ');
}
