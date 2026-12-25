// The header's links, and which one a given address belongs under. Plain
// data, so a test can read it without rendering anything.

export const NAV_LINKS = [
  { href: '/inbox', label: 'Inbox' },
  { href: '/jobs', label: 'Saved Jobs' },
  { href: '/pipeline', label: 'Pipeline' },
  { href: '/preferences', label: 'Preferences' },
  { href: '/portfolio', label: 'Portfolio' },
  { href: '/activity', label: 'Activity' },
] as const;

/** The header link an address sits under, or null for Home and anything else. A proposal sits under Inbox, where it starts. */
export function sectionOf(pathname: string | null): string | null {
  if (!pathname) return null;
  if (pathname === '/proposals' || pathname.startsWith('/proposals/')) return '/inbox';
  const hit = NAV_LINKS.find((l) => pathname === l.href || pathname.startsWith(`${l.href}/`));
  return hit ? hit.href : null;
}
